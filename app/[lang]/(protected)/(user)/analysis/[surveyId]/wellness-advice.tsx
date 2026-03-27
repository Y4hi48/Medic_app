"use client";

import React, { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { Dictionary } from "@/types/dictionary";

interface WellnessAdviceItem {
    title: string;
    content: string;
}

interface WellnessAdviceTabContentProps {
    dict: Dictionary;
    surveyId: string;
}

export default function WellnessAdviceTabContent({ dict, surveyId }: WellnessAdviceTabContentProps) {
    const [advice, setAdvice] = useState<WellnessAdviceItem[] | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            setAdvice(null);

            try {
                const response = await fetch(`/api/analysis/${surveyId}/wellness-advice`);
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
                    setAdvice(data);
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

    if (isLoading) {
        return (
            <div className="space-y-6 p-1">
                <Skeleton className="h-12 w-full bg-muted" />
                <Skeleton className="h-12 w-full bg-muted" />
                <Skeleton className="h-12 w-full bg-muted" />
            </div>
        );
    }

    if (error) {
        return <div className="text-destructive p-1">{dict?.errors?.general || "Error"}: {error}</div>;
    }

    if (!advice || advice.length === 0) {
        return <div className="p-1">{dict?.analysis?.page?.survey?.wellnessAdviceList?.empty || "No wellness advice available."}</div>;
    }

    return (
        <Accordion type="single" collapsible className="w-full">
            {advice.map((item, idx) => (
                <AccordionItem key={idx} value={`item-${idx}`}>
                    <AccordionTrigger className="text-left">
                        <span className="font-semibold text-lg">{item.title}</span>
                    </AccordionTrigger>
                    <AccordionContent>
                        <div className="text-sm whitespace-pre-line">{item.content}</div>
                    </AccordionContent>
                </AccordionItem>
            ))}
        </Accordion>
    );
}
