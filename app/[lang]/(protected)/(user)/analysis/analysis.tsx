"use client";

import { Typography } from "@/components/ui/typography";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Survey } from "@prisma/client";
import { Dictionary } from "@/types/dictionary";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { FileText, Filter, Search, Download, Eye } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useMemo, useRef } from "react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useSearchParams, useRouter } from "next/navigation";
import { ValidLocale } from "@/lib/lang/i18n";
import { cn } from "@/lib/utils";

interface AnalysisProps {
    surveys: Survey[];
    dict: Dictionary;
    lang: ValidLocale;
}

const PAGE_SIZE = 10;

export function Analysis({ surveys, dict, lang }: AnalysisProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [previewTitle, setPreviewTitle] = useState<string>("");
    const [surveysWithFiles, setSurveysWithFiles] = useState<Record<string, { hasResult: boolean }>>({});
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const searchParams = useSearchParams();
    const selectedSurveyId = searchParams?.get("selected");
    const router = useRouter();
    const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

    useEffect(() => {
        if (selectedSurveyId && itemRefs.current[selectedSurveyId]) {
            itemRefs.current[selectedSurveyId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [selectedSurveyId]);

    // Filtered surveys (memoized for performance)
    const filteredSurveys = useMemo(() => surveys.filter((survey) => {
        const matchesSearch =
            searchTerm === "" ||
            survey.survey_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
            survey.firstname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            survey.lastname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            survey.raison?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus =
            statusFilter === "all" || survey.status.toLowerCase() === statusFilter.toLowerCase();

        return matchesSearch && matchesStatus;
    }), [surveys, searchTerm, statusFilter]);

    // Only show visible surveys
    const visibleSurveys = useMemo(() => filteredSurveys.slice(0, visibleCount), [filteredSurveys, visibleCount]);

    // Check which visible surveys have result files
    useEffect(() => {
        const checkFiles = async () => {
            const surveyIds = visibleSurveys.map(s => s.survey_id);
            if (surveyIds.length === 0) {
                setSurveysWithFiles({});
                return;
            }
            const res = await fetch('/api/pdf/get-surveys-files-status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ surveyIds }),
            });
            const data = await res.json();
            setSurveysWithFiles(data);
        };
        checkFiles();
    }, [visibleSurveys]);

    // Function to handle preview with password support
    const handlePreview = async (surveyId: string, fileType: string, title: string) => {
        // Use the unified PDF viewer component
        const pdfUrl = `/api/pdf/get-survey-file?surveyId=${surveyId}&type=${fileType}`;
        setPreviewUrl(pdfUrl);
        setPreviewTitle(title);
    };

    // Function to load more surveys
    const loadMore = () => setVisibleCount((prev) => prev + PAGE_SIZE);

    return (
        <div className="space-y-4 md:space-y-6">
            <div className="space-y-1 flex flex-col md:flex-row justify-between items-center">
                <div>
                    <Typography variant="h2" className="text-2xl md:text-3xl">
                        {dict.navigation?.sidebar?.analysis || dict.analysis.page.title}
                    </Typography>
                    <Typography className="text-sm md:text-base text-muted-foreground">
                        {dict.analysis.page.description}
                    </Typography>
                </div>
                <Button className="mt-4" asChild>
                    <a href={`/${lang}/analysis/launch-analysis`}>
                        {dict.analysis.page.noAnalysis.action}
                    </a>
                </Button>
            </div>

            {surveys.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="rounded-full bg-muted p-3">
                            <FileText className="h-5 w-5 md:h-6 md:w-6 text-muted-foreground" />
                        </div>
                        <Typography variant="h2" className="mt-4 text-xl md:text-2xl">
                            {dict.analysis.page.noAnalysis.title}
                        </Typography>
                        <Typography className="text-sm md:text-base text-muted-foreground mt-2">
                            {dict.analysis.page.noAnalysis.description}
                        </Typography>
                    </CardContent>
                </Card>
            ) : (
                <>
                    <div className="flex flex-col gap-3 md:flex-row md:gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={dict.analysis.page.filters.search}
                                className="pl-8"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <Filter className="mr-2 h-4 w-4" />
                                <SelectValue placeholder={dict.analysis.page.filters.status.all} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">{dict.analysis.page.filters.status.all}</SelectItem>
                                <SelectItem value="completed">{dict.analysis.page.survey.status.completed}</SelectItem>
                                <SelectItem value="in_progress">{dict.analysis.page.survey.status.in_progress}</SelectItem>
                                <SelectItem value="pending">{dict.analysis.page.survey.status.pending}</SelectItem>
                                <SelectItem value="failed">{dict.analysis.page.survey.status.failed}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <Accordion
                        type="single"
                        collapsible
                        defaultValue={selectedSurveyId || undefined}
                        onValueChange={(val) => {
                            if (val) router.push(`/${lang}/analysis?selected=${val}`, { scroll: false });
                        }}
                    >
                        <div className="grid gap-3 md:gap-4">
                            {visibleSurveys.map((survey) => (
                                <AccordionItem
                                    key={survey.id}
                                    value={survey.survey_id}
                                    className="border-none"
                                >
                                    <div ref={el => { itemRefs.current[survey.survey_id] = el; }}>
                                        <Card>
                                            <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between space-y-2 md:space-y-0 pb-2">
                                                <div>
                                                    <CardTitle className="text-sm md:text-base font-medium">
                                                        {dict.analysis.page.survey.id.replace("{id}", survey.survey_id)}
                                                    </CardTitle>
                                                    <p className="text-xs md:text-sm text-muted-foreground">
                                                        {dict.analysis.page.survey.created.replace(
                                                            "{time}",
                                                            formatDistanceToNow(survey.date_creation, { addSuffix: true })
                                                        )}
                                                    </p>
                                                </div>
                                                <Badge
                                                    variant={
                                                        survey.status === "COMPLETED"
                                                            ? "success"
                                                            : survey.status === "PENDING"
                                                                ? "warning"
                                                                : survey.status === "IN_PROGRESS"
                                                                    ? "default"
                                                                    : survey.status === "IN_TRAITMENT"
                                                                        ? "secondary"
                                                                        : survey.status === "FAILED"
                                                                            ? "destructive"
                                                                            : "secondary"
                                                    }
                                                    className={cn("text-xs",
                                                        survey.status === "COMPLETED" && "bg-green-100 text-green-700",
                                                        survey.status === "PENDING" && "bg-yellow-100 text-yellow-700",
                                                        survey.status === "IN_PROGRESS" && "bg-blue-100 text-blue-700",
                                                        survey.status === "IN_TRAITMENT" && "bg-purple-100 text-purple-700",
                                                        survey.status === "FAILED" && "bg-red-100 text-red-700",
                                                        !["COMPLETED", "PENDING", "IN_PROGRESS", "IN_TRAITMENT", "FAILED"].includes(survey.status) && "bg-gray-100 text-gray-700"
                                                    )}
                                                >
                                                    {dict.analysis.page.survey.status[survey.status.toLowerCase() as keyof typeof dict.analysis.page.survey.status] || survey.status}
                                                </Badge>
                                            </CardHeader>
                                            <CardContent>
                                                <AccordionTrigger className="py-0 hover:no-underline">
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
                                                </AccordionTrigger>
                                                <AccordionContent className="pt-4">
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
                                                                            survey.survey_id,
                                                                            "original",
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
                                                            {survey.status === "COMPLETED" && surveysWithFiles[survey.survey_id]?.hasResult && (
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
                                                                                survey.survey_id,
                                                                                "result",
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
                                                    </div>
                                                    {survey.status === "COMPLETED" && (
                                                        <div className="flex gap-2 mt-2">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="w-full"
                                                                asChild
                                                            >
                                                                <a href={`/${lang}/analysis/${survey.survey_id}?section=markers`}>
                                                                    {dict.analysis.page.survey.markerGrid.viewAllMarkers}
                                                                </a>
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="w-full"
                                                                asChild
                                                            >
                                                                <a href={`/${lang}/analysis/${survey.survey_id}?section=interpretation-summary`}>
                                                                    {dict.analysis.page.survey.synthesisList.title}
                                                                </a>
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="w-full"
                                                                asChild
                                                            >
                                                                <a href={`/${lang}/analysis/${survey.survey_id}?section=wellness-advice`}>
                                                                    {dict.analysis.page.survey.wellnessAdviceList?.title || 'Wellness Advice'}
                                                                </a>
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="w-full"
                                                                asChild
                                                            >
                                                                <a href={`/${lang}/analysis/${survey.survey_id}?section=action-plan`}>
                                                                    {dict.analysis.page.survey.actionPlanList?.title || 'Action Plan'}
                                                                </a>
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="w-full"
                                                                asChild
                                                            >
                                                                <a href={`/${lang}/analysis/${survey.survey_id}?section=doctor-questions`}>
                                                                    {dict.analysis.page.survey.doctorQuestionsList?.title || 'Questions for your doctor'}
                                                                </a>
                                                            </Button>
                                                        </div>
                                                    )}
                                                </AccordionContent>
                                            </CardContent>
                                        </Card>
                                    </div>
                                </AccordionItem>
                            ))}
                        </div>
                    </Accordion>

                    {/* Load More Button */}
                    {visibleCount < filteredSurveys.length && (
                        <Button onClick={loadMore} className="w-full mt-4">
                            Load More
                        </Button>
                    )}

                    {/* PDF Preview Modal */}
                    <Dialog open={!!previewUrl} onOpenChange={() => setPreviewUrl(null)}>
                        <DialogContent className="sm:max-w-4xl md:max-w-5xl lg:max-w-6xl xl:max-w-7xl w-[95vw] h-[90vh] flex flex-col p-0">
                            <DialogHeader className="p-4 border-b">
                                <DialogTitle className="truncate">{previewTitle}</DialogTitle>
                            </DialogHeader>
                            <div className="flex-1 p-0 overflow-hidden">
                                {previewUrl && (
                                    <iframe
                                        src={previewUrl}
                                        width="100%"
                                        height="100%"
                                        frameBorder="0"
                                    />
                                )}
                            </div>
                        </DialogContent>
                    </Dialog>
                </>
            )}
        </div>
    );
} 