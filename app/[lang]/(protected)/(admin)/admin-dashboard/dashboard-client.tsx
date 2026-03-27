"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Overview } from "@/components/charts/overview";
import { RecentSurveys } from "./recent-surveys";
import { SurveysByStatus } from "@/components/charts/surveys-by-status";
import { Dictionary } from "@/types/dictionary";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { SurveyStatus, PaymentStatus } from "@prisma/client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DashboardUpdateEvent } from "@/lib/events/dashboard-events";

// Define the API response types
export interface SurveyData {
    survey_id: string;
    status: SurveyStatus;
    payment_status: PaymentStatus;
    date_creation: string;
    user: {
        name: string | null;
        email: string | null;
    };
}

interface DashboardApiResponse {
    totalUsers: number;
    usersByRole: { role: string; _count: number }[];
    surveysByStatus: { status: SurveyStatus; _count: number }[];
    surveysByPayment: { payment_status: PaymentStatus; _count: number }[];
    recentSurveys: SurveyData[];
    surveysLast30Days: { date_creation: string; _count: number }[];
}

export interface ProcessedDashboardData {
    totalUsers: number;
    usersByRole: { role: string; _count: number }[];
    surveysByStatus: { status: SurveyStatus; _count: number }[];
    surveysByPayment: { payment_status: PaymentStatus; _count: number }[];
    recentSurveys: (SurveyData & { date_creation: Date })[];
    surveysLast30Days: { date_creation: Date; _count: number }[];
}

interface DashboardClientProps {
    initialData: ProcessedDashboardData;
    dict: Dictionary;
}



export function DashboardClient({ initialData, dict }: DashboardClientProps) {
    const params = useParams();
    const lang = params?.lang as string;
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // State for event-based dashboard updates
    const [data, setData] = useState<ProcessedDashboardData>(initialData);
    const eventSourceRef = useRef<EventSource | null>(null);

    // Function to refresh dashboard data (only called when events occur)
    const refreshDashboardData = async () => {
        try {
            const response = await fetch('/api/admin/dashboard');
            if (response.ok) {
                const apiData = await response.json() as DashboardApiResponse;
                // Process data (convert strings to Date objects)
                const processedData: ProcessedDashboardData = {
                    ...apiData,
                    recentSurveys: apiData.recentSurveys.map((survey) => ({
                        ...survey,
                        date_creation: new Date(survey.date_creation)
                    } as SurveyData & { date_creation: Date })),
                    surveysLast30Days: apiData.surveysLast30Days.map((item) => ({
                        ...item,
                        date_creation: new Date(item.date_creation)
                    }))
                };
                setData(processedData);
            }
        } catch (error) {
            console.error('Error refreshing dashboard data:', error);
            toast.error("Failed to refresh dashboard data");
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
                        // Just maintain connection status
                        return;
                    }

                    if (eventData.type === 'survey_status_changed' || eventData.type === 'survey_created' || eventData.type === 'email_status_changed') {
                        console.log('🔔 Dashboard event received:', eventData.type, eventData.data);

                        // For email status changes, only refresh email tasks, not full dashboard
                        if (eventData.type === 'email_status_changed') {
                            console.log('📧 Email status changed, refreshing email tasks only');
                            const emailRefreshEvent = new CustomEvent('refreshEmailTasks');
                            window.dispatchEvent(emailRefreshEvent);
                        } else {
                            // For survey status changes, refresh dashboard data
                            console.log('📊 Survey status changed, refreshing dashboard');
                            refreshDashboardData();
                        }
                    }
                } catch (error) {
                    console.error('Error parsing event data:', error);
                }
            };

            eventSource.onerror = (error) => {
                console.error('Dashboard events error:', error);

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
    }, [mounted]);

    // Set up listener for refresh events from other components (legacy support)
    useEffect(() => {
        const handleRefreshEvent = () => {
            refreshDashboardData();
        };

        window.addEventListener('refreshDashboardData', handleRefreshEvent);
        return () => window.removeEventListener('refreshDashboardData', handleRefreshEvent);
    }, []);

    // 🚀 NO MORE TIME UPDATES OR MANUAL REFRESH - 100% EVENT-BASED!

    // Use current data
    const displayData = data;



    return (
        <div className="flex-1 space-y-4">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
                    {dict.adminDashboard.page.title}
                </h2>
            </div>
            <div className="grid gap-3 grid-cols-2 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs md:text-sm font-medium">
                            {dict.adminDashboard.cards.totalUsers}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl md:text-2xl font-bold">{displayData.totalUsers}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs md:text-sm font-medium">
                            {dict.adminDashboard.cards.totalSurveys}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl md:text-2xl font-bold">
                            {displayData.surveysByStatus.reduce((acc, curr) => acc + curr._count, 0)}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs md:text-sm font-medium">
                            {dict.adminDashboard.cards.completedSurveys}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl md:text-2xl font-bold">
                            {displayData.surveysByStatus.find((s) => s.status === "COMPLETED")?._count || 0}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs md:text-sm font-medium">
                            {dict.adminDashboard.cards.paidSurveys}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl md:text-2xl font-bold">
                            {displayData.surveysByPayment.find((s) => s.payment_status === "PAID")?._count || 0}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Grid */}
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
                <Card className="col-span-1">
                    <CardHeader>
                        <CardTitle>{dict.adminDashboard.charts.surveyOverview.title}</CardTitle>
                        <CardDescription>{dict.adminDashboard.charts.surveyOverview.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Overview data={displayData.surveysLast30Days} />
                    </CardContent>
                </Card>
                <Card className="col-span-1">
                    <CardHeader>
                        <CardTitle>{dict.adminDashboard.charts.surveyStatus.title}</CardTitle>
                        <CardDescription>{dict.adminDashboard.charts.surveyStatus.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <SurveysByStatus data={displayData.surveysByStatus} dict={dict} />
                    </CardContent>
                </Card>
                <Card className="col-span-2">
                    <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                            <CardTitle>{dict.adminDashboard.charts.recentSurveys.title}</CardTitle>
                            <CardDescription>{dict.adminDashboard.charts.recentSurveys.description}</CardDescription>
                        </div>
                        <Link href={`/${lang}/admin-dashboard/surveys`}>
                            <Button variant="outline" size="sm" className="gap-1">
                                {dict.adminDashboard.seeAll}
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </Link>
                    </CardHeader>
                    <CardContent>
                        <RecentSurveys data={displayData.recentSurveys} dict={dict} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
} 