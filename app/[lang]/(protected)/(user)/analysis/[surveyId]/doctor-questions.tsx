"use client";

import React, { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Dictionary } from "@/types/dictionary";

interface DoctorQuestionItem {
    category: string;
    question: string;
}

interface DoctorQuestionsTabContentProps {
    dict: Dictionary;
    surveyId: string;
}

export default function DoctorQuestionsTabContent({ dict, surveyId }: DoctorQuestionsTabContentProps) {
    const [questions, setQuestions] = useState<DoctorQuestionItem[] | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            setQuestions(null);

            try {
                const response = await fetch(`/api/analysis/${surveyId}/doctor-questions`);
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
                    setQuestions(data);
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

    const d = dict?.analysis?.page?.survey?.doctorQuestionsList;

    if (isLoading) {
        return (
            <div className="space-y-6 p-1">
                <Skeleton className="h-10 w-full bg-muted" />
                <Skeleton className="h-10 w-full bg-muted" />
                <Skeleton className="h-10 w-full bg-muted" />
            </div>
        );
    }

    if (error) {
        return <div className="text-destructive p-1">{dict?.errors?.general || "Error"}: {error}</div>;
    }

    if (!questions || questions.length === 0) {
        return <div className="p-1">{d?.empty || "No questions for your doctor available."}</div>;
    }

    return (
        <ul className="space-y-6 p-1">
            {questions.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                    <span className="mt-1.5 w-3 h-3 rounded-full shrink-0 bg-muted" />
                    <div>
                        {item.category && <div className="text-xs text-muted-foreground mb-1">{item.category}</div>}
                        <div className="text-sm whitespace-pre-line">{item.question}</div>
                    </div>
                </li>
            ))}
        </ul>
    );
}
