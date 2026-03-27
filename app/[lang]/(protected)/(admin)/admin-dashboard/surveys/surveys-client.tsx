"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { DataTable } from "./data-table";
import { Survey } from "./columns";
import { Dictionary } from "@/types/dictionary";
import { toast } from "sonner";
import { DashboardUpdateEvent } from "@/lib/events/dashboard-events";

interface SurveysClientProps {
    initialData: Survey[];
    pageCount: number;
    initialPage: number;
    sortingState?: { field?: string; order?: 'asc' | 'desc' };
    searchValue?: string;
    dict: Dictionary;
    totalItems: number;
}

export function SurveysClient({
    initialData,
    pageCount,
    initialPage,
    sortingState,
    searchValue,
    dict,
    totalItems
}: SurveysClientProps) {
    const [data, setData] = useState<Survey[]>(initialData);
    const [mounted, setMounted] = useState(false);
    const [emailTasks, setEmailTasks] = useState<Record<string, Array<{
        type: string
        status: string
        sentAt: Date | null
        scheduledFor: Date
    }>>>({});
    const eventSourceRef = useRef<EventSource | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Memoize survey IDs to prevent unnecessary fetches
    const surveyIds = useMemo(() => {
        return data.map(item => item.survey_id).join(',');
    }, [data]);

    // Function to fetch email tasks with debouncing
    const fetchEmailTasks = useCallback(() => {
        if (surveyIds && data.length > 0) {
            console.log('🔄 Fetching email tasks for surveys page:', surveyIds);
            fetch(`/api/admin/email-tasks?surveyIds=${surveyIds}`)
                .then(res => res.json())
                .then(data => {
                    if (data.emailTasks) {
                        setEmailTasks(data.emailTasks);
                    }
                })
                .catch(error => {
                    console.error('Failed to fetch email tasks:', error);
                });
        }
    }, [surveyIds, data.length]);

    // Fetch email tasks when survey data changes
    useEffect(() => {
        if (mounted && data.length > 0) {
            fetchEmailTasks();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mounted, fetchEmailTasks]);

    // Debounced email refresh function
    const refreshEmailTasks = useCallback(() => {
        console.log('📧 Email refresh triggered for surveys page');
        fetchEmailTasks();
    }, [fetchEmailTasks]);

    // Listen for custom email refresh events with debouncing
    useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        const handleEmailRefresh = () => {
            console.log('🎧 Email refresh event received in surveys page');
            // Debounce the email refresh to prevent loops
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                refreshEmailTasks();
            }, 100); // 100ms debounce
        };

        window.addEventListener('refreshEmailTasks', handleEmailRefresh);
        return () => {
            window.removeEventListener('refreshEmailTasks', handleEmailRefresh);
            clearTimeout(timeoutId);
        };
    }, [refreshEmailTasks]);

    // Merge email tasks with survey data
    const enrichedData = useMemo(() => {
        return data.map(survey => ({
            ...survey,
            emailTasks: emailTasks[survey.survey_id] || []
        }));
    }, [data, emailTasks]);

    // Function to refresh surveys data (only called when events occur)
    const refreshSurveysData = async () => {
        try {
            // Build the current URL with all search params
            const currentUrl = new URL(window.location.href);
            const searchParams = currentUrl.searchParams;

            // Call the API to get fresh data
            const apiUrl = `/api/admin/surveys?${searchParams.toString()}`;
            const response = await fetch(apiUrl);

            if (response.ok) {
                const apiData = await response.json();
                // Process data (convert strings to Date objects)
                const processedData: Survey[] = apiData.surveys.map((survey: Survey) => ({
                    ...survey,
                    date_creation: new Date(survey.date_creation)
                }));
                setData(processedData);
            }
        } catch (error) {
            console.error('Error refreshing surveys data:', error);
            toast.error("Failed to refresh surveys data");
        }
    };

    // Set up Server-Sent Events connection
    useEffect(() => {
        if (!mounted) return;

        const connectToEvents = () => {
            if (eventSourceRef.current) {
                eventSourceRef.current.close();
            }

            const eventSource = new EventSource('/api/admin/dashboard/events');
            eventSourceRef.current = eventSource;

            eventSource.onmessage = (event) => {
                try {
                    const eventData: DashboardUpdateEvent = JSON.parse(event.data);

                    if (eventData.type === 'heartbeat') {
                        // Just maintain connection
                        return;
                    }

                    if (eventData.type === 'survey_status_changed' || eventData.type === 'survey_created' || eventData.type === 'email_status_changed') {
                        console.log('🔔 Surveys page event received:', eventData.type, eventData.data);

                        // For email status changes, only refresh email tasks, not full surveys data
                        if (eventData.type === 'email_status_changed') {
                            console.log('📧 Email status changed, refreshing email tasks only');
                            refreshEmailTasks();
                        } else {
                            // For survey status changes, refresh surveys data
                            console.log('📊 Survey status changed, refreshing surveys data');
                            refreshSurveysData();
                        }
                    }
                } catch (error) {
                    console.error('Error parsing event data:', error);
                }
            };

            eventSource.onerror = (error) => {
                console.error('Surveys events error:', error);

                // Reconnect after 5 seconds
                setTimeout(() => {
                    if (mounted) {
                        connectToEvents();
                    }
                }, 5000);
            };
        };

        connectToEvents();

        // Cleanup on unmount
        return () => {
            if (eventSourceRef.current) {
                eventSourceRef.current.close();
            }
        };
    }, [mounted, refreshEmailTasks]);

    // Set up listener for refresh events from other components (legacy support)
    useEffect(() => {
        const handleRefreshEvent = () => {
            refreshSurveysData();
        };

        window.addEventListener('refreshDashboardData', handleRefreshEvent);
        return () => window.removeEventListener('refreshDashboardData', handleRefreshEvent);
    }, []);

    return (
        <div className="flex-1 flex-col space-y-8">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">All Surveys</h2>
                    <p className="text-muted-foreground">
                        View and manage all surveys in the system
                    </p>
                </div>
            </div>
            <DataTable
                data={enrichedData}
                pageCount={pageCount}
                initialPage={initialPage}
                sortingState={sortingState}
                searchValue={searchValue}
                dict={dict}
                totalItems={totalItems}
            />
        </div>
    );
} 