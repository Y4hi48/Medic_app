"use client";

import React, { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/types/dictionary";

interface SynthesisItem {
    category: string;
    status: "alert" | "warning" | "normal" | "excellent";
    title: string;
    description: string;
}

const STATUS_COLORS: Record<string, string> = {
    alert: "bg-destructive text-destructive",
    warning: "bg-warning text-warning",
    normal: "bg-success text-success",
    excellent: "bg-blue-500 text-blue-500",
};

interface InterpretationSummaryTabContentProps {
    dict: Dictionary;
    surveyId: string;
}

export default function InterpretationSummaryTabContent({ dict, surveyId }: InterpretationSummaryTabContentProps) {
    const [synthesis, setSynthesis] = useState<SynthesisItem[] | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedFilters, setSelectedFilters] = useState<Set<'all' | 'excellent' | 'normal' | 'warning' | 'alert'>>(new Set(['all']));

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            setSynthesis(null);

            try {
                const response = await fetch(`/api/analysis/${surveyId}/interpretation-summary`);
                if (!response.ok) {
                    if (response.status === 404) {
                        // For 404, data is null, no error state.
                    } else {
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
                    setSynthesis(data);
                }
            } catch (e) {
                if (!error) {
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

    // Filter synthesis items based on selected filters
    const filteredSynthesis = synthesis && selectedFilters.has('all')
        ? synthesis
        : synthesis?.filter(item => selectedFilters.has(item.status as 'excellent' | 'normal' | 'warning' | 'alert'));

    // Calculate counts for each status
    const statusCounts = synthesis ? {
        all: synthesis.length,
        excellent: synthesis.filter(item => item.status === 'excellent').length,
        normal: synthesis.filter(item => item.status === 'normal').length,
        warning: synthesis.filter(item => item.status === 'warning').length,
        alert: synthesis.filter(item => item.status === 'alert').length,
    } : {
        all: 0,
        excellent: 0,
        normal: 0,
        warning: 0,
        alert: 0,
    };

    // Define the order: All – Excellent – Normal – Warning – Alert
    const filterStatuses: ('all' | 'excellent' | 'normal' | 'warning' | 'alert')[] = ['all', 'excellent', 'normal', 'warning', 'alert'];

    const handleFilterToggle = (status: 'all' | 'excellent' | 'normal' | 'warning' | 'alert') => {
        setSelectedFilters(prev => {
            const newFilters = new Set(prev);

            if (status === 'all') {
                // If "all" is clicked, select only "all" and deselect others
                return new Set(['all']);
            } else {
                // If an individual filter is clicked
                newFilters.delete('all'); // Remove "all" if present

                if (newFilters.has(status)) {
                    newFilters.delete(status); // Toggle off if already selected
                } else {
                    newFilters.add(status); // Toggle on if not selected
                }

                // If no individual filters are selected, default back to "all"
                if (newFilters.size === 0) {
                    newFilters.add('all');
                }

                return newFilters;
            }
        });
    };

    if (isLoading) {
        return (
            <div className="space-y-6 p-1">
                <div className="flex gap-2 mb-6">
                    {filterStatuses.map((status) => (
                        <Skeleton key={status} className="h-10 w-32 bg-muted" />
                    ))}
                </div>
                <Skeleton className="h-20 w-full bg-muted" />
                <Skeleton className="h-20 w-full bg-muted" />
                <Skeleton className="h-20 w-full bg-muted" />
            </div>
        );
    }

    if (error) {
        return <div className="text-destructive p-1">{dict?.errors?.general || "Error"}: {error}</div>;
    }

    if (!synthesis || synthesis.length === 0) {
        return <div className="p-1">{dict?.analysis?.page?.survey?.synthesisList?.empty || "No interpretation summary available."}</div>;
    }

    return (
        <div className="space-y-6 p-1">
            <div className="flex gap-2">
                {filterStatuses.map((status) => {
                    const filterText = dict.analysis?.page?.survey?.synthesisList?.filter?.[status] || status.charAt(0).toUpperCase() + status.slice(1);
                    const count = statusCounts[status];
                    const isSelected = selectedFilters.has(status);
                    return (
                        <Button
                            key={status}
                            variant={isSelected ? 'default' : 'outline'}
                            className={isSelected ? '' : 'text-muted-foreground'}
                            onClick={() => handleFilterToggle(status)}
                        >
                            {filterText} ({count})
                        </Button>
                    );
                })}
            </div>
            <ul className="space-y-6">
                {filteredSynthesis?.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                        <span className={`mt-1.5 w-3 h-3 rounded-full shrink-0 ${STATUS_COLORS[item.status]?.split(" ")[0] || "bg-gray-300"}`}></span>
                        <div>
                            <div className={`font-semibold text-lg flex items-center gap-2 ${STATUS_COLORS[item.status]?.split(" ")[1] || "text-gray-700"}`}>
                                {item.title}
                            </div>
                            <div className="text-xs text-muted-foreground mb-1">{item.category}</div>
                            <div className="text-sm whitespace-pre-line">{item.description}</div>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
