"use client";

import React, { useState, useEffect } from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Skeleton } from "@/components/ui/skeleton";
import type { Dictionary } from "@/types/dictionary";

interface ActionPlanItem {
    priority: string;
    action: string;
    details: string;
    health_goals: string;
}

const PRIORITY_COLORS: Record<string, string> = {
    high: 'bg-destructive',
    élevée: 'bg-destructive', // Assuming French for élevé(e)
    medium: 'bg-warning',
    moyenne: 'bg-warning', // Assuming French for moyen(ne)
    low: 'bg-success',
    faible: 'bg-success',   // Assuming French for faible
};

interface ActionPlanTabContentProps {
    dict: Dictionary;
    surveyId: string;
}

export default function ActionPlanTabContent({ dict, surveyId }: ActionPlanTabContentProps) {
    const [actionPlan, setActionPlan] = useState<ActionPlanItem[] | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            setActionPlan(null);

            try {
                const response = await fetch(`/api/analysis/${surveyId}/action-plan`);
                if (!response.ok) {
                    if (response.status === 404) {
                        // For 404, data is null (due to reset), no error state is set.
                        // Loading will be set to false in finally.
                        // The component will show the "No data" message.
                    } else {
                        // For other errors, construct message and set error state.
                        let errorMessage = `HTTP error! status: ${response.status}`;
                        try {
                            const errorData = await response.json();
                            if (errorData && typeof errorData.error === 'string') {
                                errorMessage = errorData.error;
                            } else if (errorData && errorData.error) {
                                errorMessage = `Server returned an error: ${JSON.stringify(errorData.error)}`;
                            } else if (errorData && typeof errorData.message === 'string') {
                                errorMessage = errorData.message;
                            }
                        } catch {
                            errorMessage = `HTTP error! status: ${response.status}. Failed to parse error response.`;
                        }
                        setError(errorMessage);
                    }
                } else {
                    const data = await response.json();
                    setActionPlan(data);
                }
            } catch (e) {
                // Catch network errors or other unexpected issues
                if (!error) { // Avoid overwriting a server-sent error message if already set
                    if (e instanceof Error) {
                        setError(e.message);
                    } else {
                        setError("An unknown error occurred.");
                    }
                }
            } finally {
                setIsLoading(false);
            }
        };

        if (surveyId) {
            fetchData();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [surveyId]);

    const d = dict?.analysis?.page?.survey?.actionPlanList;

    if (isLoading) {
        return (
            <div className="space-y-2 p-1">
                <Skeleton className="h-10 w-full bg-muted" />
                <Skeleton className="h-10 w-full bg-muted" />
                <Skeleton className="h-10 w-full bg-muted" />
                <Skeleton className="h-10 w-full bg-muted" />
            </div>
        );
    }

    if (error) {
        return <div className="text-destructive p-1">{dict?.errors?.general || "Error"}: {error}</div>;
    }

    if (!actionPlan || actionPlan.length === 0) {
        return <div className="p-1">{d?.empty || "No action plan available."}</div>;
    }

    return (
        <Table className="p-1">
            <TableHeader>
                <TableRow>
                    <TableHead>{d?.priority || "Priority"}</TableHead>
                    <TableHead>{d?.action || "Action"}</TableHead>
                    <TableHead>{d?.details || "Details"}</TableHead>
                    <TableHead>{d?.healthGoals || "Health Goals"}</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {actionPlan.map((item, idx) => (
                    <TableRow key={idx}>
                        <TableCell>
                            <div className="flex items-center gap-2">
                                <span className={`inline-block w-3 h-3 rounded-full mr-2 align-middle ${PRIORITY_COLORS[item.priority.toLowerCase()] || 'bg-muted'}`}></span>
                                {d?.priorities?.[item.priority.toLowerCase() as keyof typeof d.priorities]}
                            </div>
                        </TableCell>
                        <TableCell>{item.action}</TableCell>
                        <TableCell>{item.details}</TableCell>
                        <TableCell>{item.health_goals}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}
