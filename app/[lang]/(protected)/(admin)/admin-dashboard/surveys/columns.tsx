"use client"

import { ColumnDef } from "@tanstack/react-table"
import { SurveyStatus, PaymentStatus } from "@prisma/client"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { ArrowUpDown, FileText, Mail, RefreshCcw, StopCircle, ExternalLink } from "lucide-react"
import { Dictionary } from "@/types/dictionary"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { useEffect, useState } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { usePathname } from "next/navigation"
import { EmailStatusIndicatorsCompact } from "@/components/ui/email-status-indicators"

export type Survey = {
    id: string
    survey_id: string
    status: SurveyStatus
    payment_status: PaymentStatus
    date_creation: Date
    user: {
        name: string | null
        email: string | null
    }
    emailTasks?: Array<{
        type: string
        status: string
        sentAt: Date | null
        scheduledFor: Date
    }>
}

// Client-side only component for formatting dates
function FormattedDate({ date, dict }: { date: Date; dict: Dictionary }) {
    const [formattedDate, setFormattedDate] = useState<string>("")

    useEffect(() => {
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

        // Clean up interval on unmount
        return () => clearInterval(intervalId)
    }, [date, dict.adminDashboard.timeFormat])

    return <>{formattedDate}</>
}

// Client component to handle the pathname
function DetailsButton({ surveyId, dict }: { surveyId: string, dict: Dictionary }) {
    const pathname = usePathname()
    const lang = pathname?.split('/')[1] || 'en' // Extract language from URL path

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

export const columns = (
    dict: Dictionary,
    handleViewPdf: (surveyId: string) => void,
    handleSendEmail: (surveyId: string) => Promise<void>,
    handleRetryTreatment: (surveyId: string) => Promise<void>,
    handleInterruptTreatment: (surveyId: string) => Promise<void>,
    isSendingEmail: Record<string, boolean>,
    isRetrying: Record<string, boolean>,
    isInterrupting: Record<string, boolean>,
    activeProcesses: Record<string, boolean>
): ColumnDef<Survey>[] => [
        {
            id: "select",
            header: ({ table }) => (
                <Checkbox
                    checked={
                        table.getIsAllPageRowsSelected() ||
                        (table.getIsSomePageRowsSelected() && "indeterminate")
                    }
                    onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                    aria-label="Select all"
                />
            ),
            cell: ({ row }) => (
                <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(!!value)}
                    aria-label="Select row"
                />
            ),
            enableSorting: false,
            enableHiding: false,
            enableGlobalFilter: false,
        },
        {
            accessorKey: "user",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="w-full flex justify-start"
                    >
                        {dict.adminDashboard.charts.recentSurveys.table.headers.user}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => {
                const user = row.getValue("user") as { name: string | null, email: string | null }
                return (
                    <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                            <AvatarFallback>
                                {user.name?.charAt(0).toUpperCase() || 'U'}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                            <span className="text-sm font-medium">{user.name || dict.adminDashboard.charts.recentSurveys.table.unknown}</span>
                            <span className="text-xs text-muted-foreground">{user.email}</span>
                        </div>
                    </div>
                )
            },
            enableGlobalFilter: true,
            sortingFn: (rowA, rowB) => {
                const userA = rowA.getValue("user") as { name: string | null, email: string | null }
                const userB = rowB.getValue("user") as { name: string | null, email: string | null }
                const nameA = userA.name || userA.email || ""
                const nameB = userB.name || userB.email || ""
                return nameA.localeCompare(nameB)
            }
        },
        {
            accessorKey: "survey_id",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="w-full flex justify-start"
                    >
                        {dict.adminDashboard.charts.recentSurveys.table.headers.surveyId}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => {
                const id = row.getValue("survey_id") as string
                return <div className="font-mono text-xs">{id}</div>
            },
            enableGlobalFilter: true,
        },
        {
            accessorKey: "status",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="w-full flex justify-start"
                    >
                        {dict.adminDashboard.charts.recentSurveys.table.headers.status}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => {
                const status = row.getValue("status") as SurveyStatus
                let statusText = dict.adminDashboard.charts.recentSurveys.table.status.pending

                if (status === "IN_PROGRESS") {
                    statusText = dict.adminDashboard.charts.recentSurveys.table.status.in_progress
                } else if (status === "IN_TRAITMENT") {
                    statusText = dict.adminDashboard.charts.recentSurveys.table.status.in_traitment
                } else {
                    statusText = dict.adminDashboard.charts.recentSurveys.table.status[status.toLowerCase() as keyof typeof dict.adminDashboard.charts.recentSurveys.table.status]
                }

                return (
                    <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium
                    ${status === "COMPLETED" && 'bg-green-100 text-green-700'}
                    ${status === "PENDING" && 'bg-yellow-100 text-yellow-700'}
                    ${status === "IN_PROGRESS" && 'bg-blue-100 text-blue-700'}
                    ${status === "IN_TRAITMENT" && 'bg-purple-100 text-purple-700'}
                    ${status === "FAILED" && 'bg-red-100 text-red-700'}
                `}>
                        {statusText}
                    </div>
                )
            },
            enableGlobalFilter: false,
            filterFn: (row, id, value) => {
                return value.includes(row.getValue(id))
            },
        },
        {
            accessorKey: "payment_status",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="w-full flex justify-start"
                    >
                        {dict.adminDashboard.charts.recentSurveys.table.headers.paymentStatus}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => {
                const paymentStatus = row.getValue("payment_status") as PaymentStatus
                const statusText = dict.adminDashboard.charts.recentSurveys.table.paymentStatus[paymentStatus.toLowerCase() as keyof typeof dict.adminDashboard.charts.recentSurveys.table.paymentStatus]

                return (
                    <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium
                    ${paymentStatus === 'PAID' && 'bg-green-100 text-green-700'}
                    ${paymentStatus === 'UNPAID' && 'bg-yellow-100 text-yellow-700'}
                    ${paymentStatus === 'FAILED' && 'bg-red-100 text-red-700'}
                `}>
                        {statusText}
                    </div>
                )
            },
            enableGlobalFilter: false,
            filterFn: (row, id, value) => {
                return value.includes(row.getValue(id))
            },
        },
        {
            id: "emails",
            header: () => (
                <div className="text-center">
                    Emails
                </div>
            ),
            cell: ({ row }) => {
                const survey = row.original
                return (
                    <div className="flex justify-center">
                        <EmailStatusIndicatorsCompact
                            emailTasks={survey.emailTasks || []}
                            dict={dict}
                            className="justify-center"
                            surveyId={survey.survey_id}
                        />
                    </div>
                )
            },
            enableSorting: false,
            enableGlobalFilter: false,
        },
        {
            accessorKey: "date_creation",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="w-full flex justify-start"
                    >
                        {dict.adminDashboard.charts.recentSurveys.table.headers.created}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => {
                const date = row.getValue("date_creation") as Date
                return <div className="text-muted-foreground">
                    <FormattedDate date={date} dict={dict} />
                </div>
            },
            sortingFn: (rowA, rowB, columnId) => {
                const dateA = rowA.getValue(columnId) as Date
                const dateB = rowB.getValue(columnId) as Date
                return dateA.getTime() - dateB.getTime()
            }
        },
        {
            id: "actions",
            header: () => (
                <div className="text-right">
                    {dict.adminDashboard.charts.recentSurveys.table.headers.actions}
                </div>
            ),
            cell: ({ row }) => {
                const survey = row.original

                return (
                    <TooltipProvider>
                        <div className="flex justify-end space-x-1">
                            {survey.status === "COMPLETED" && (
                                <>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleViewPdf(survey.survey_id)}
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
                                                onClick={() => handleSendEmail(survey.survey_id)}
                                                disabled={isSendingEmail[survey.survey_id]}
                                                className="text-green-600 hover:text-green-800 hover:bg-green-100"
                                            >
                                                <Mail className={`h-4 w-4 ${isSendingEmail[survey.survey_id] ? 'animate-pulse' : ''}`} />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            {dict.adminDashboard.charts.recentSurveys.actions.sendEmail}
                                        </TooltipContent>
                                    </Tooltip>
                                </>
                            )}

                            {survey.status === "IN_TRAITMENT" && activeProcesses[survey.survey_id] && (
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleInterruptTreatment(survey.survey_id)}
                                            disabled={isInterrupting[survey.survey_id]}
                                            className="text-red-600 hover:text-red-800 hover:bg-red-100"
                                        >
                                            <StopCircle className={`h-4 w-4 ${isInterrupting[survey.survey_id] ? 'animate-pulse' : ''}`} />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        {dict.adminDashboard.charts.recentSurveys.actions.interruptAnalysis}
                                    </TooltipContent>
                                </Tooltip>
                            )}

                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleRetryTreatment(survey.survey_id)}
                                        disabled={isRetrying[survey.survey_id] || (survey.status === "IN_TRAITMENT" && activeProcesses[survey.survey_id])}
                                    >
                                        <RefreshCcw className={`h-4 w-4 ${isRetrying[survey.survey_id] ||
                                            (survey.status === "IN_TRAITMENT" && activeProcesses[survey.survey_id])
                                            ? 'animate-spin'
                                            : ''
                                            }`} />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    {survey.status === "IN_TRAITMENT"
                                        ? activeProcesses[survey.survey_id]
                                            ? dict.adminDashboard.charts.recentSurveys.actions.analysisInProgress
                                            : dict.adminDashboard.charts.recentSurveys.actions.analysisStuck
                                        : dict.adminDashboard.charts.recentSurveys.actions.retryAnalysis
                                    }
                                </TooltipContent>
                            </Tooltip>

                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <DetailsButton surveyId={row.getValue("survey_id")} dict={dict} />
                                </TooltipTrigger>
                                <TooltipContent>
                                    {dict.analysis.page.survey.viewDetails}
                                </TooltipContent>
                            </Tooltip>
                        </div>
                    </TooltipProvider>
                )
            },
            enableSorting: false,
        },
    ] 