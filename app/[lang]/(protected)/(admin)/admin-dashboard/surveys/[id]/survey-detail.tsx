"use client"

import { Typography } from "@/components/ui/typography"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, FileText, Download, Eye, Send, Play, Square, Loader2 } from "lucide-react"
import Link from "next/link"
import { useState, useEffect } from "react"
import { Survey, SurveyStatus } from "@prisma/client"
import { Dictionary } from "@/types/dictionary"
import { ValidLocale } from "@/lib/lang/i18n"
import { useRouter } from "next/navigation"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { useServerConfig } from '@/lib/server-config-provider'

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

interface SurveyDetailProps {
    survey: Survey & {
        user: {
            id: string;
            name: string | null;
            email: string | null;
        } | null;
    };
    dict: Dictionary;
    lang: ValidLocale;
}

export default function SurveyDetail({ survey, dict, lang }: SurveyDetailProps) {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [previewTitle, setPreviewTitle] = useState<string>("");
    const [isSendingEmail, setIsSendingEmail] = useState(false);
    const [isRetrying, setIsRetrying] = useState(false);
    const [isInterrupting, setIsInterrupting] = useState(false);
    const router = useRouter();
    const { serverConfig } = useServerConfig();

    // Function to handle preview
    const handlePreview = (url: string, title: string) => {
        setPreviewUrl(url);
        setPreviewTitle(title);
    };

    // Function to handle sending email
    const handleSendEmail = async (surveyId: string) => {
        try {
            setIsSendingEmail(true);
            const response = await fetch('/api/survey/send-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ survey_id: surveyId }),
            });

            if (!response.ok) {
                throw new Error('Failed to send email');
            }

            router.refresh();
        } catch (error) {
            console.error('Error sending email:', error);
        } finally {
            setIsSendingEmail(false);
        }
    };

    // Function to handle retrying treatment
    const handleRetryTreatment = async (surveyId: string) => {
        try {
            setIsRetrying(true);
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

            if (!response.ok) {
                throw new Error('Failed to retry treatment');
            }

            router.refresh();
        } catch (error) {
            console.error('Error retrying treatment:', error);
        } finally {
            setIsRetrying(false);
        }
    };

    // Function to handle interrupting treatment
    const handleInterruptTreatment = async (surveyId: string) => {
        try {
            setIsInterrupting(true);
            const response = await fetch('/api/survey/interrupt-treatment', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ survey_id: surveyId }),
            });

            if (!response.ok) {
                throw new Error('Failed to interrupt treatment');
            }

            router.refresh();
        } catch (error) {
            console.error('Error interrupting treatment:', error);
        } finally {
            setIsInterrupting(false);
        }
    };

    return (
        <Card>
            <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between space-y-2 md:space-y-0 pb-2">
                <div>
                    <CardTitle className="text-sm md:text-base font-medium">
                        {dict.analysis.page.survey.id.replace("{id}", survey.survey_id)}
                    </CardTitle>
                    <p className="text-xs md:text-sm text-muted-foreground">
                        {dict.analysis.page.survey.created.split("{time}")[0]}
                        <FormattedDate date={survey.date_creation} dict={dict} />
                        {dict.analysis.page.survey.created.split("{time}")[1]}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium
                        ${survey.status === ("COMPLETED" as SurveyStatus) && 'bg-green-100 text-green-700'}
                        ${survey.status === ("PENDING" as SurveyStatus) && 'bg-yellow-100 text-yellow-700'}
                        ${survey.status === ("IN_PROGRESS" as SurveyStatus) && 'bg-blue-100 text-blue-700'}
                        ${survey.status === ("IN_TRAITMENT" as SurveyStatus) && 'bg-purple-100 text-purple-700'}
                        ${survey.status === ("FAILED" as SurveyStatus) && 'bg-red-100 text-red-700'}
                    `}>
                        {survey.status === ("IN_PROGRESS" as SurveyStatus)
                            ? dict.adminDashboard.charts.recentSurveys.table.status.in_progress
                            : survey.status === ("IN_TRAITMENT" as SurveyStatus)
                                ? dict.adminDashboard.charts.recentSurveys.table.status.in_traitment
                                : dict.adminDashboard.charts.recentSurveys.table.status[survey.status.toLowerCase() as keyof typeof dict.adminDashboard.charts.recentSurveys.table.status]
                        }
                    </div>
                    <Button variant="outline" size="sm" asChild>
                        <Link href={`/${lang}/admin-dashboard/surveys`}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back
                        </Link>
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    <div className="flex items-center space-x-4">
                        <div className="space-y-1 text-left">
                            <p className="text-sm font-medium leading-none">
                                {survey.firstname} {survey.lastname}
                            </p>
                            {survey.raison && (
                                <p className="text-xs md:text-sm text-muted-foreground">
                                    {dict.analysis.page.survey.reason.replace("{reason}", survey.raison)}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="space-y-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4">
                            {/* Patient Info */}
                            <div className="space-y-2">
                                <Typography variant="small" className="font-semibold">
                                    {dict.analysis.page.survey.patientInfo.title}
                                </Typography>
                                <div className="space-y-2 md:gap-4 text-xs md:text-sm">
                                    <div>
                                        <span className="text-muted-foreground">
                                            {dict.analysis.page.survey.patientInfo.name}:
                                        </span>{" "}
                                        {survey.firstname} {survey.lastname}
                                    </div>
                                    {survey.age && (
                                        <div>
                                            <span className="text-muted-foreground">
                                                {dict.analysis.page.survey.patientInfo.age}:
                                            </span>{" "}
                                            {survey.age}
                                        </div>
                                    )}
                                    {survey.sexe && (
                                        <div>
                                            <span className="text-muted-foreground">
                                                {dict.analysis.page.survey.patientInfo.sex}:
                                            </span>{" "}
                                            {survey.sexe}
                                        </div>
                                    )}
                                    {survey.taille && (
                                        <div>
                                            <span className="text-muted-foreground">
                                                {dict.analysis.page.survey.patientInfo.height}:
                                            </span>{" "}
                                            {survey.taille} {survey.unit_taille}
                                        </div>
                                    )}
                                    {survey.poids && (
                                        <div>
                                            <span className="text-muted-foreground">
                                                {dict.analysis.page.survey.patientInfo.weight}:
                                            </span>{" "}
                                            {survey.poids} {survey.unit_poids}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Lifestyle Info */}
                            {(survey.fume || survey.alcool || survey.physique || survey.regime) && (
                                <div className="space-y-2">
                                    <Typography variant="small" className="font-semibold">
                                        {dict.analysis.page.survey.lifestyle.title}
                                    </Typography>
                                    <div className="space-y-2 text-sm">
                                        {survey.fume && (
                                            <div>
                                                <span className="text-muted-foreground">
                                                    {dict.analysis.page.survey.lifestyle.smoking}:
                                                </span>{" "}
                                                {survey.fume}
                                            </div>
                                        )}
                                        {survey.alcool && (
                                            <div>
                                                <span className="text-muted-foreground">
                                                    {dict.analysis.page.survey.lifestyle.alcohol}:
                                                </span>{" "}
                                                {survey.alcool}
                                            </div>
                                        )}
                                        {survey.physique && (
                                            <div>
                                                <span className="text-muted-foreground">
                                                    {dict.analysis.page.survey.lifestyle.activity}:
                                                </span>{" "}
                                                {survey.physique}
                                            </div>
                                        )}
                                        {survey.regime && (
                                            <div>
                                                <span className="text-muted-foreground">
                                                    {dict.analysis.page.survey.lifestyle.diet}:
                                                </span>{" "}
                                                {survey.regime}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Medical History */}
                            {(survey.antecedents_medicaux || survey.antecedents_familiaux || survey.medicament_en_cours || survey.symptomes_actuels || survey.allergie) && (
                                <div className="space-y-2">
                                    <Typography variant="small" className="font-semibold">
                                        {dict.analysis.page.survey.medicalHistory.title}
                                    </Typography>
                                    <div className="space-y-2 text-sm">
                                        {survey.antecedents_medicaux && (
                                            <div>
                                                <span className="text-muted-foreground">
                                                    {dict.analysis.page.survey.medicalHistory.personal}:
                                                </span>{" "}
                                                {survey.antecedents_medicaux}
                                            </div>
                                        )}
                                        {survey.antecedents_familiaux && (
                                            <div>
                                                <span className="text-muted-foreground">
                                                    {dict.analysis.page.survey.medicalHistory.family}:
                                                </span>{" "}
                                                {survey.antecedents_familiaux}
                                            </div>
                                        )}
                                        {survey.medicament_en_cours && (
                                            <div>
                                                <span className="text-muted-foreground">
                                                    {dict.analysis.page.survey.medicalHistory.medications}:
                                                </span>{" "}
                                                {survey.medicament_en_cours}
                                            </div>
                                        )}
                                        {survey.symptomes_actuels && (
                                            <div>
                                                <span className="text-muted-foreground">
                                                    {dict.analysis.page.survey.medicalHistory.symptoms}:
                                                </span>{" "}
                                                {survey.symptomes_actuels}
                                            </div>
                                        )}
                                        {survey.allergie && (
                                            <div>
                                                <span className="text-muted-foreground">
                                                    {dict.analysis.page.survey.medicalHistory.allergie}:
                                                </span>{" "}
                                                {survey.allergie}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Files and Actions */}
                        <div className="space-y-4">
                            {/* Files */}
                            <div className="space-y-2">
                                <Typography variant="small" className="font-semibold">
                                    {dict.analysis.page.survey.files.title}
                                </Typography>
                                <div className="flex flex-col border rounded-lg p-3">
                                    <div className="flex items-center gap-3 md:gap-4">
                                        <div className="w-12 h-12 md:w-16 md:h-20 bg-muted rounded-md flex items-center justify-center overflow-hidden">
                                            <FileText className="h-6 w-6 md:h-8 md:w-8 text-muted-foreground" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs md:text-sm font-medium truncate">
                                                {dict.analysis.page.survey.files.original}
                                            </p>
                                            <p className="text-xs text-muted-foreground truncate">
                                                {survey.survey_id}.pdf
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2 mt-3 md:mt-4">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="flex-1 h-8 text-xs"
                                            onClick={() => handlePreview(
                                                `/api/pdf/get-survey-file?surveyId=${survey.survey_id}&type=original`,
                                                dict.analysis.page.survey.files.original
                                            )}
                                        >
                                            <Eye className="mr-2 h-3 w-3 md:h-4 md:w-4" />
                                        </Button>
                                        <Button size="sm" variant="outline" className="flex-1 h-8 text-xs" asChild>
                                            <a href={`/api/pdf/get-survey-file?surveyId=${survey.survey_id}&type=original`} download={`${survey.survey_id}.pdf`}>
                                                <Download className="mr-2 h-3 w-3 md:h-4 md:w-4" />
                                            </a>
                                        </Button>
                                    </div>
                                </div>

                                {survey.status === ("COMPLETED" as SurveyStatus) && (
                                    <div className="flex flex-col border rounded-lg p-3 md:p-4">
                                        <div className="flex items-center gap-3 md:gap-4">
                                            <div className="w-12 h-16 md:w-16 md:h-20 bg-muted rounded-md flex items-center justify-center overflow-hidden">
                                                <FileText className="h-6 w-6 md:h-8 md:w-8 text-muted-foreground" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs md:text-sm font-medium truncate">
                                                    {dict.analysis.page.survey.files.result}
                                                </p>
                                                <p className="text-xs text-muted-foreground truncate">
                                                    {survey.survey_id}.pdf
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex gap-2 mt-3 md:mt-4">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="flex-1 h-8 text-xs"
                                                onClick={() => handlePreview(
                                                    `/api/pdf/get-survey-file?surveyId=${survey.survey_id}&type=result`,
                                                    dict.analysis.page.survey.files.result
                                                )}
                                            >
                                                <Eye className="mr-2 h-3 w-3 md:h-4 md:w-4" />
                                            </Button>
                                            <Button size="sm" variant="outline" className="flex-1 h-8 text-xs" asChild>
                                                <a href={`/api/pdf/get-survey-file?surveyId=${survey.survey_id}&type=result`} download={`${survey.survey_id}.pdf`}>
                                                    <Download className="mr-2 h-3 w-3 md:h-4 md:w-4" />
                                                </a>
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Admin Actions */}
                            <div className="space-y-2">
                                <Typography variant="small" className="font-semibold">
                                    {dict.adminDashboard.charts.recentSurveys.table.headers.actions}
                                </Typography>
                                <div className="space-y-2">
                                    <Button
                                        variant="outline"
                                        className="w-full flex items-center justify-center"
                                        onClick={() => handleSendEmail(survey.survey_id)}
                                        disabled={isSendingEmail}
                                    >
                                        {isSendingEmail ? (
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        ) : (
                                            <Send className="mr-2 h-4 w-4" />
                                        )}
                                        {dict.adminDashboard.charts.recentSurveys.actions.sendEmail}
                                    </Button>

                                    {survey.status === "IN_TRAITMENT" ? (
                                        <Button
                                            variant="destructive"
                                            className="w-full flex items-center justify-center"
                                            onClick={() => handleInterruptTreatment(survey.survey_id)}
                                            disabled={isInterrupting}
                                        >
                                            {isInterrupting ? (
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            ) : (
                                                <Square className="mr-2 h-4 w-4" />
                                            )}
                                            {dict.adminDashboard.charts.recentSurveys.actions.interruptAnalysis}
                                        </Button>
                                    ) : (
                                        <Button
                                            variant="default"
                                            className="w-full flex items-center justify-center"
                                            onClick={() => handleRetryTreatment(survey.survey_id)}
                                            disabled={isRetrying || survey.status === ("IN_TRAITMENT" as SurveyStatus)}
                                        >
                                            {isRetrying || survey.status === ("IN_TRAITMENT" as SurveyStatus) ? (
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            ) : (
                                                <Play className="mr-2 h-4 w-4" />
                                            )}
                                            {dict.adminDashboard.charts.recentSurveys.actions.retryAnalysis}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>

            {/* PDF Preview Modal */}
            <Dialog open={!!previewUrl} onOpenChange={() => setPreviewUrl(null)}>
                <DialogContent className="max-w-7xl w-[95vw] h-[95vh] p-3 md:p-6 flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="text-sm md:text-base">{previewTitle}</DialogTitle>
                    </DialogHeader>
                    <div className="flex-1 relative mt-2 md:mt-4">
                        {previewUrl && (
                            <iframe
                                src={`${previewUrl}#toolbar=0`}
                                className="absolute inset-0 w-full h-full rounded-md"
                                title="PDF Preview"
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </Card>
    );
} 