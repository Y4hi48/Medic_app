"use client"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { SurveyStatus, PaymentStatus } from "@prisma/client"
import { Dictionary } from "@/types/dictionary"
import { useEffect, useState, useCallback, useMemo } from "react"
import { RefreshCcw, StopCircle, FileText, Mail, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { EmailStatusIndicatorsCompact } from "@/components/ui/email-status-indicators"

import { usePathname } from "next/navigation"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { useServerConfig } from '@/lib/server-config-provider'

// Client-side only component for formatting dates
function FormattedDate({ date, dict }: { date: Date; dict: Dictionary }) {
    const [formattedDate, setFormattedDate] = useState<string>("");
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Format date in a consistent way
    const formatDate = (date: Date): string => {
        // Convert UTC to local time and add 1 hour to compensate for GMT+1
        const localDate = new Date(date.getTime() + (date.getTimezoneOffset() * 60000) + (60 * 60 * 1000));
        const day = String(localDate.getDate()).padStart(2, '0');
        const month = String(localDate.getMonth() + 1).padStart(2, '0');
        const year = localDate.getFullYear();
        const hours = String(localDate.getHours()).padStart(2, '0');
        const minutes = String(localDate.getMinutes()).padStart(2, '0');
        return `${day}/${month}/${year} ${hours}:${minutes}`;
    };

    useEffect(() => {
        if (!mounted) return;

        // Format the date initially
        const updateFormattedDate = () => {
            const now = new Date();
            const diffMs = now.getTime() - date.getTime();
            const diffMins = Math.floor(diffMs / 60000);
            const diffHours = Math.floor(diffMins / 60);
            const diffDays = Math.floor(diffHours / 24);

            // Use dictionary strings for translation
            if (diffMins < 1) {
                setFormattedDate(dict.adminDashboard.timeFormat.justNow);
            } else if (diffMins === 1) {
                setFormattedDate(dict.adminDashboard.timeFormat.minuteAgo);
            } else if (diffMins < 60) {
                setFormattedDate(dict.adminDashboard.timeFormat.minutesAgo.replace('{count}', diffMins.toString()));
            } else if (diffHours === 1) {
                setFormattedDate(dict.adminDashboard.timeFormat.hourAgo);
            } else if (diffHours < 24) {
                setFormattedDate(dict.adminDashboard.timeFormat.hoursAgo.replace('{count}', diffHours.toString()));
            } else if (diffDays === 1) {
                setFormattedDate(dict.adminDashboard.timeFormat.dayAgo);
            } else {
                setFormattedDate(dict.adminDashboard.timeFormat.daysAgo.replace('{count}', diffDays.toString()));
            }
        }

        // Update immediately
        updateFormattedDate()

        // Set up an interval to update the relative time every minute
        const intervalId = setInterval(updateFormattedDate, 60000)

        return () => clearInterval(intervalId)
    }, [mounted, date, dict.adminDashboard.timeFormat]);

    // During SSR or before hydration, return a simple formatted date
    if (!mounted) {
        return <>{formatDate(date)}</>;
    }

    return <>{formattedDate}</>;
}

// Client component to handle the pathname for details button
function DetailsButton({ surveyId, dict }: { surveyId: string, dict: Dictionary }) {
    const pathname = usePathname()
    const lang = pathname?.split('/')[1] || 'en' // Extract language from URL path, fallback to 'en'

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    asChild
                >
                    <a href={`/${lang}/admin-dashboard/surveys/${surveyId}`}>
                        <ExternalLink className="h-4 w-4" />
                    </a>
                </Button>
            </TooltipTrigger>
            <TooltipContent>
                {dict.analysis.page.survey.viewDetails}
            </TooltipContent>
        </Tooltip>
    )
}

interface RecentSurveysProps {
    data: {
        survey_id: string
        status: SurveyStatus
        payment_status: PaymentStatus
        date_creation: Date
        user: {
            name: string | null
            email: string | null
        }
    }[]
    dict: Dictionary
}

export function RecentSurveys({ data, dict }: RecentSurveysProps) {
    const [isRetrying, setIsRetrying] = useState<Record<string, boolean>>({});
    const [isInterrupting, setIsInterrupting] = useState<Record<string, boolean>>({});
    const [isSendingEmail, setIsSendingEmail] = useState<Record<string, boolean>>({});
    const [selectedPdfUrl, setSelectedPdfUrl] = useState<string>("");
    const [pdfDialogOpen, setPdfDialogOpen] = useState(false);
    const [emailTasks, setEmailTasks] = useState<Record<string, Array<{
        type: string
        status: string
        sentAt: Date | null
        scheduledFor: Date
    }>>>({});
    const { serverConfig } = useServerConfig();

    // Get the 5 most recent items (memoized to prevent unnecessary re-renders)
    const recentItems = useMemo(() => {
        return [...data]
            .sort((a, b) => new Date(b.date_creation).getTime() - new Date(a.date_creation).getTime())
            .slice(0, 5);
    }, [data]);

    // Memoize survey IDs to prevent unnecessary fetches
    const surveyIds = useMemo(() => {
        return recentItems.map(item => item.survey_id).join(',');
    }, [recentItems]);

    // Function to fetch email tasks with debouncing
    const fetchEmailTasks = useCallback(() => {
        if (surveyIds) {
            console.log('🔄 Fetching email tasks for:', surveyIds);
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
    }, [surveyIds]);

    // Fetch email tasks for recent surveys (only on initial load and when survey IDs change)
    useEffect(() => {
        fetchEmailTasks();
    }, [fetchEmailTasks]);

    // Function to trigger dashboard refresh
    const refreshDashboard = () => {
        // Trigger a refresh of the dashboard data immediately
        const refreshEvent = new CustomEvent('refreshDashboardData');
        window.dispatchEvent(refreshEvent);
    };

    // Debounced email refresh function
    const refreshEmailTasks = useCallback(() => {
        console.log('📧 Email refresh triggered');
        fetchEmailTasks();
    }, [fetchEmailTasks]);

    // Listen for custom email refresh events with debouncing
    useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        const handleEmailRefresh = () => {
            console.log('🎧 Email refresh event received');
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

    const handleRetryTreatment = async (surveyId: string) => {
        try {
            setIsRetrying(prev => ({ ...prev, [surveyId]: true }));

            const response = await fetch('/api/survey/retry-treatment', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    survey_id: surveyId,
                    server: serverConfig
                }),
            });

            const data = await response.json();

            if (data.success) {
                toast.success(dict.adminDashboard.toasts.retrySuccess);
                refreshDashboard(); // Refresh immediately
            } else {
                // Only show dictionary-based message
                toast.error(dict.adminDashboard.toasts.retryError);
            }
        } catch {
            // Only show dictionary-based message
            toast.error(dict.adminDashboard.toasts.generalError);
        } finally {
            setIsRetrying(prev => ({ ...prev, [surveyId]: false }));
        }
    };

    const handleInterruptTreatment = async (surveyId: string) => {
        try {
            setIsInterrupting(prev => ({ ...prev, [surveyId]: true }));

            const response = await fetch('/api/survey/interrupt-treatment', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ survey_id: surveyId }),
            });

            const data = await response.json();

            if (data.success) {
                toast.success(dict.adminDashboard.toasts.interruptSuccess);
                refreshDashboard(); // Refresh immediately
            } else {
                // Only show dictionary-based message
                toast.error(dict.adminDashboard.toasts.interruptError);
            }
        } catch {
            // Only show dictionary-based message
            toast.error(dict.adminDashboard.toasts.generalError);
        } finally {
            setIsInterrupting(prev => ({ ...prev, [surveyId]: false }));
        }
    };

    const handleViewPdf = (surveyId: string) => {
        setSelectedPdfUrl(`/api/survey/view-pdf?survey_id=${surveyId}`);
        setPdfDialogOpen(true);
    };

    const handleSendEmail = async (surveyId: string) => {
        try {
            setIsSendingEmail(prev => ({ ...prev, [surveyId]: true }));

            const response = await fetch('/api/survey/send-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ survey_id: surveyId }),
            });

            const data = await response.json();

            if (data.success) {
                toast.success(dict.adminDashboard.toasts.emailSuccess);
            } else {
                // Only show dictionary-based message
                toast.error(dict.adminDashboard.toasts.emailError);
            }
        } catch {
            // Only show dictionary-based message
            toast.error(dict.adminDashboard.toasts.generalError);
        } finally {
            setIsSendingEmail(prev => ({ ...prev, [surveyId]: false }));
        }
    };

    return (
        <TooltipProvider>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{dict.adminDashboard.charts.recentSurveys.table.headers.user}</TableHead>
                        <TableHead>{dict.adminDashboard.charts.recentSurveys.table.headers.surveyId}</TableHead>
                        <TableHead>{dict.adminDashboard.charts.recentSurveys.table.headers.status}</TableHead>
                        <TableHead>{dict.adminDashboard.charts.recentSurveys.table.headers.paymentStatus}</TableHead>
                        <TableHead>Emails</TableHead>
                        <TableHead>{dict.adminDashboard.charts.recentSurveys.table.headers.created}</TableHead>
                        <TableHead className="text-right">{dict.adminDashboard.charts.recentSurveys.table.headers.actions}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {recentItems.map((item) => (
                        <TableRow key={item.survey_id}>
                            <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                    <Avatar className="h-8 w-8">
                                        <AvatarFallback>
                                            {item.user.name?.charAt(0).toUpperCase() || 'U'}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex flex-col">
                                        <span className="text-sm font-medium">{item.user.name || dict.adminDashboard.charts.recentSurveys.table.unknown}</span>
                                        <span className="text-xs text-muted-foreground">{item.user.email}</span>
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell className="font-mono text-xs">{item.survey_id}</TableCell>
                            <TableCell>
                                <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium
                    ${item.status === SurveyStatus.COMPLETED && 'bg-green-100 text-green-700'}
                    ${item.status === SurveyStatus.PENDING && 'bg-yellow-100 text-yellow-700'}
                    ${item.status === SurveyStatus.IN_PROGRESS && 'bg-blue-100 text-blue-700'}
                    ${item.status === SurveyStatus.IN_TRAITMENT && 'bg-purple-100 text-purple-700'}
                    ${item.status === SurveyStatus.FAILED && 'bg-red-100 text-red-700'}
                  `}>
                                    {item.status === SurveyStatus.IN_PROGRESS
                                        ? dict.adminDashboard.charts.recentSurveys.table.status.in_progress
                                        : item.status === SurveyStatus.IN_TRAITMENT
                                            ? dict.adminDashboard.charts.recentSurveys.table.status.in_traitment
                                            : dict.adminDashboard.charts.recentSurveys.table.status[item.status.toLowerCase() as keyof typeof dict.adminDashboard.charts.recentSurveys.table.status]
                                    }
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium
                    ${item.payment_status === 'PAID' && 'bg-green-100 text-green-700'}
                    ${item.payment_status === 'UNPAID' && 'bg-yellow-100 text-yellow-700'}
                    ${item.payment_status === 'FAILED' && 'bg-red-100 text-red-700'}
                  `}>
                                    {dict.adminDashboard.charts.recentSurveys.table.paymentStatus[item.payment_status.toLowerCase() as keyof typeof dict.adminDashboard.charts.recentSurveys.table.paymentStatus]}
                                </div>
                            </TableCell>
                            <TableCell>
                                <EmailStatusIndicatorsCompact
                                    emailTasks={emailTasks[item.survey_id] || []}
                                    dict={dict}
                                    className="justify-center"
                                    surveyId={item.survey_id}
                                />
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                                <FormattedDate date={item.date_creation} dict={dict} />
                            </TableCell>
                            <TableCell className="text-right">
                                <div className="flex justify-end space-x-1">
                                    {/* Completed surveys - View PDF button */}
                                    {item.status === SurveyStatus.COMPLETED && (
                                        <>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleViewPdf(item.survey_id)}
                                                        className="text-blue-600 hover:text-blue-800 hover:bg-blue-100"
                                                    >
                                                        <FileText className="h-4 w-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    {dict.adminDashboard.charts.recentSurveys.actions.viewPdf}
                                                </TooltipContent>
                                            </Tooltip>

                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleSendEmail(item.survey_id)}
                                                        disabled={isSendingEmail[item.survey_id]}
                                                        className="text-green-600 hover:text-green-800 hover:bg-green-100"
                                                    >
                                                        <Mail className={`h-4 w-4 ${isSendingEmail[item.survey_id] ? 'animate-pulse' : ''}`} />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    {dict.adminDashboard.charts.recentSurveys.actions.sendEmail}
                                                </TooltipContent>
                                            </Tooltip>
                                        </>
                                    )}

                                    {/* Show interrupt button for all surveys in treatment */}
                                    {item.status === SurveyStatus.IN_TRAITMENT && (
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleInterruptTreatment(item.survey_id)}
                                                    disabled={isInterrupting[item.survey_id]}
                                                    className="text-red-600 hover:text-red-800 hover:bg-red-100"
                                                >
                                                    <StopCircle className={`h-4 w-4 ${isInterrupting[item.survey_id] ? 'animate-pulse' : ''}`} />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                {dict.adminDashboard.charts.recentSurveys.actions.interruptAnalysis}
                                            </TooltipContent>
                                        </Tooltip>
                                    )}

                                    {/* Retry treatment button */}
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleRetryTreatment(item.survey_id)}
                                                disabled={isRetrying[item.survey_id] || item.status === SurveyStatus.IN_TRAITMENT}
                                            >
                                                <RefreshCcw className={`h-4 w-4 ${isRetrying[item.survey_id] || item.status === SurveyStatus.IN_TRAITMENT ? 'animate-spin' : ''}`} />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            {item.status === SurveyStatus.IN_TRAITMENT
                                                ? dict.adminDashboard.charts.recentSurveys.actions.analysisInProgress
                                                : dict.adminDashboard.charts.recentSurveys.actions.retryAnalysis
                                            }
                                        </TooltipContent>
                                    </Tooltip>

                                    {/* Details button */}
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <DetailsButton surveyId={item.survey_id} dict={dict} />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            {dict.analysis.page.survey.viewDetails}
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>

            {/* PDF Viewer Dialog */}
            <Dialog open={pdfDialogOpen} onOpenChange={setPdfDialogOpen}>
                <DialogContent className="sm:max-w-[90%] max-h-[90vh] p-0">
                    <DialogHeader className="p-4 pb-0">
                        <DialogTitle>{dict.adminDashboard.charts.recentSurveys.pdfViewer.title}</DialogTitle>
                        <DialogDescription>
                            {dict.adminDashboard.charts.recentSurveys.pdfViewer.description}
                        </DialogDescription>
                        <div className="flex justify-end pt-2">
                            <Button
                                size="sm"
                                variant="outline"
                                asChild
                            >
                                <a href={selectedPdfUrl} target="_blank" rel="noopener noreferrer">
                                    Open in New Tab
                                </a>
                            </Button>
                        </div>
                    </DialogHeader>
                    <div className="p-0 w-full h-[calc(90vh-110px)]">
                        {selectedPdfUrl && (
                            <iframe
                                src={`${selectedPdfUrl}`}
                                className="w-full h-full border-0"
                                title="Survey PDF"
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </TooltipProvider>
    )
} 