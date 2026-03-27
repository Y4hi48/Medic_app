"use client";

import { Typography } from "@/components/ui/typography";
import { Card, CardContent } from "@/components/ui/card";
import { formatDistanceToNow } from "date-fns";
import { fr, enUS } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { SurveyStatus } from "@prisma/client";
import { Dictionary } from "@/types/dictionary";
import { Activity, FileText, CheckCircle2, AlertCircle, Clock, XCircle, ChevronRight, UploadCloud, Trash2 } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/lib/lang/language-provider";
import { cn } from "@/lib/utils";

// Exporting the types needed by page.tsx
export interface ActivitySurvey {
    id: string; // This is the ActivityLog ID
    survey_id: string; // This is the original survey_id (e.g. from Survey model)
    status: SurveyStatus;
    date_creation: Date; // This will be the ActivityLog createdAt date
    type: 'survey';
    surveyType?: 'patient' | 'animal'; // Corrected to 'patient'
    rawType?: string; // To store the original ActivityLog type e.g. survey_created
    activityDate: Date; // Added for sorting consistency, maps to createdAt from ActivityLog
}

export interface ActivityDocumentUpload {
    id: string; // ActivityLog ID
    documentName: string;
    uploadDate: Date; // ActivityLog createdAt date
    fileType?: string; // from UserDocument, if we decide to fetch/pass it
    type: 'document_upload';
    rawType?: string;
    activityDate: Date;
}

export interface ActivityDocumentDelete {
    id: string; // ActivityLog ID
    documentName: string;
    deletedDate: Date; // ActivityLog createdAt date
    type: 'document_deleted';
    rawType?: string;
    activityDate: Date;
}

export type CombinedActivity = ActivitySurvey | ActivityDocumentUpload | ActivityDocumentDelete;

interface RecentActivitiesProps {
    activities: CombinedActivity[];
    dict: Dictionary;
}

export function RecentActivities({ activities: allActivities, dict }: RecentActivitiesProps) {
    const { locale } = useLanguage();

    const getActivityIcon = (item: CombinedActivity) => {
        if (item.type === 'survey') {
            switch (item.status) {
                case "COMPLETED":
                    return <CheckCircle2 className="h-3 w-3 md:h-4 md:w-4 text-green-500" />;
                case "IN_PROGRESS":
                    return <Clock className="h-3 w-3 md:h-4 md:w-4 text-yellow-500" />;
                case "FAILED":
                    return <XCircle className="h-3 w-3 md:h-4 md:w-4 text-red-500" />;
                default:
                    return <AlertCircle className="h-3 w-3 md:h-4 md:w-4 text-gray-500" />;
            }
        } else if (item.type === 'document_upload') {
            return <UploadCloud className="h-3 w-3 md:h-4 md:w-4 text-blue-500" />;
        } else if (item.type === 'document_deleted') {
            return <Trash2 className="h-3 w-3 md:h-4 md:w-4 text-red-500" />;
        }
        return <AlertCircle className="h-3 w-3 md:h-4 md:w-4 text-gray-500" />;
    };

    const getActivityMessage = (item: CombinedActivity) => {
        if (item.type === 'survey') {
            const status = item.status.toLowerCase() as keyof typeof dict.adminDashboard.charts.recentSurveys.table.status;
            return dict.adminDashboard.charts.recentSurveys.table.status[status];
        } else if (item.type === 'document_upload') {
            return dict.recentActivities.page.document?.uploaded || "Uploaded";
        } else if (item.type === 'document_deleted') {
            return dict.recentActivities.page.document?.deleted || "Deleted";
        }
        return "";
    };

    const formatDate = (date: Date) => {
        const dateLocale = locale === 'fr-fr' ? fr : enUS;
        return dict.recentActivities.page.survey.created.replace(
            "{time}",
            formatDistanceToNow(date, { addSuffix: true, locale: dateLocale })
        );
    };

    return (
        <div className="space-y-4 md:space-y-6 p-2 md:p-0">
            <div className="space-y-1 md:space-y-2">
                <Typography variant="h2" className="flex items-center gap-2 text-xl md:text-2xl">
                    <Activity className="h-5 w-5 md:h-6 md:w-6" />
                    {dict.recentActivities.page.title}
                </Typography>
                <Typography className="text-sm md:text-base text-muted-foreground">
                    {dict.recentActivities.page.description}
                </Typography>
            </div>

            {allActivities.length === 0 ? (
                <Card className="mx-auto max-w-md">
                    <CardContent className="flex flex-col items-center justify-center py-6 md:py-8 text-center">
                        <div className="rounded-full bg-muted p-2 md:p-3">
                            <Activity className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                        </div>
                        <Typography variant="h2" className="mt-3 md:mt-4 text-lg md:text-xl">
                            {dict.recentActivities.page.noActivities.title}
                        </Typography>
                        <Typography className="text-xs md:text-sm text-muted-foreground mt-1 md:mt-2">
                            {dict.recentActivities.page.noActivities.description}
                        </Typography>
                    </CardContent>
                </Card>
            ) : (
                <div className="relative">
                    {/* Timeline line */}
                    <div className="absolute left-2.5 md:left-3.5 top-0 h-full w-px bg-border" />

                    <div className="space-y-3 md:space-y-6">
                        {allActivities.map((item) => (
                            <div key={item.id} className="relative flex gap-3 md:gap-4">
                                {/* Timeline dot */}
                                <div className="absolute left-0 rounded-full bg-background p-1 md:p-1.5 ring-2 ring-border">
                                    {getActivityIcon(item)}
                                </div>

                                <div className="flex-1 ml-8 md:ml-10">
                                    {item.type === 'survey' ? (
                                        <Link
                                            href={`/${locale}/analysis?selected=${item.survey_id}`}
                                            className="block transition-colors hover:no-underline group"
                                        >
                                            <Card className="group-hover:bg-muted/50">
                                                <CardContent className="p-3 md:p-4">
                                                    <div className="flex flex-col space-y-2">
                                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-0">
                                                            <div className="flex items-center gap-2">
                                                                <FileText className="h-3 w-3 md:h-4 md:w-4 text-muted-foreground" />
                                                                <span className="text-xs md:text-sm font-medium">
                                                                    {dict.recentActivities.page.survey.id.replace("{id}", item.survey_id)}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                {item.type.startsWith("survey") && item.status && (
                                                                    <Badge
                                                                        variant={
                                                                            item.status === "COMPLETED" ? "success" :
                                                                                item.status === "PENDING" ? "warning" :
                                                                                    item.status === "IN_PROGRESS" ? "default" :
                                                                                        item.status === "IN_TRAITMENT" ? "secondary" :
                                                                                            item.status === "FAILED" ? "destructive" :
                                                                                                "secondary"
                                                                        }
                                                                        className={cn("capitalize text-xs",
                                                                            item.status === "COMPLETED" && "bg-green-100 text-green-700",
                                                                            item.status === "PENDING" && "bg-yellow-100 text-yellow-700",
                                                                            item.status === "IN_PROGRESS" && "bg-blue-100 text-blue-700",
                                                                            item.status === "IN_TRAITMENT" && "bg-purple-100 text-purple-700",
                                                                            item.status === "FAILED" && "bg-red-100 text-red-700",
                                                                            !["COMPLETED", "PENDING", "IN_PROGRESS", "IN_TRAITMENT", "FAILED"].includes(item.status) && "bg-gray-100 text-gray-700"
                                                                        )}
                                                                    >
                                                                        {getActivityMessage(item)}
                                                                    </Badge>
                                                                )}
                                                                <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 md:gap-2">
                                                            <Clock className="h-2.5 w-2.5 md:h-3 text-muted-foreground" />
                                                            <span className="text-[10px] md:text-xs text-muted-foreground">
                                                                {formatDate(item.date_creation)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </Link>
                                    ) : item.type === 'document_upload' ? (
                                        <Link
                                            href={`/${locale}/documents`}
                                            className="block transition-colors hover:no-underline group"
                                        >
                                            <Card className="group-hover:bg-muted/50">
                                                <CardContent className="p-3 md:p-4">
                                                    <div className="flex flex-col space-y-2">
                                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-0">
                                                            <div className="flex items-center gap-2">
                                                                <UploadCloud className="h-3 w-3 md:h-4 md:w-4 text-muted-foreground" />
                                                                <span className="text-xs md:text-sm font-medium">
                                                                    {dict.recentActivities.page.document?.title || "Document Activity"}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <Badge variant="secondary" className="text-[10px] md:text-xs">
                                                                    {getActivityMessage(item)}
                                                                </Badge>
                                                                <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 md:gap-2">
                                                            <Clock className="h-2.5 w-2.5 md:h-3 text-muted-foreground" />
                                                            <span className="text-[10px] md:text-xs text-muted-foreground">
                                                                {formatDate(item.uploadDate)}
                                                            </span>
                                                        </div>
                                                        {item.documentName && (
                                                            <div className="flex items-center gap-1.5 md:gap-2 pt-1">
                                                                <FileText className="h-2.5 w-2.5 md:h-3 md:w-3 text-muted-foreground" />
                                                                <span className="truncate text-sm font-medium text-foreground/90" title={item.documentName}>
                                                                    {item.documentName || dict.recentActivities.page.document?.defaultName || "Document"}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </Link>
                                    ) : item.type === 'document_deleted' ? (
                                        <div className="block group">
                                            <Card className="bg-muted/30">
                                                <CardContent className="p-3 md:p-4">
                                                    <div className="flex flex-col space-y-2">
                                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-0">
                                                            <div className="flex items-center gap-2">
                                                                <Trash2 className="h-3 w-3 md:h-4 md:w-4 text-muted-foreground" />
                                                                <span className="text-xs md:text-sm font-medium">
                                                                    {dict.recentActivities.page.document?.deletedTitle || "Document Deleted"}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <Badge variant="destructive" className="text-[10px] md:text-xs">
                                                                    {getActivityMessage(item)}
                                                                </Badge>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 md:gap-2">
                                                            <Clock className="h-2.5 w-2.5 md:h-3 text-muted-foreground" />
                                                            <span className="text-[10px] md:text-xs text-muted-foreground">
                                                                {formatDate(item.deletedDate)}
                                                            </span>
                                                        </div>
                                                        {item.documentName && (
                                                            <div className="flex items-center gap-2 pt-1">
                                                                <FileText className="h-3 w-3 md:h-4 md:w-4 text-muted-foreground/70" />
                                                                <span className="truncate text-xs md:text-sm text-muted-foreground/90" title={item.documentName}>
                                                                    {item.documentName}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
} 