"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from 'next/navigation';
import { Dictionary } from "@/types/dictionary";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import MarkersTabContent from "./markers";
import InterpretationSummaryTabContent from "./interpretation-summary";
import WellnessAdviceTabContent from "./wellness-advice";
import ActionPlanTabContent from "./action-plan";
import DoctorQuestionsTabContent from "./doctor-questions";

interface SurveyAnalysisProps {
    lang: string;
    surveyId: string;
    dict: Dictionary;
}

export default function SurveyAnalysis({ lang, surveyId, dict }: SurveyAnalysisProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const currentSection = searchParams?.get('section') || 'markers';

    const [activeSection, setActiveSection] = useState(currentSection);

    useEffect(() => {
        setActiveSection(currentSection);
    }, [currentSection]);

    // If dictionary is undefined, don't render content
    if (!dict) return null;

    const handleSectionChange = (newlyClickedSectionValue: string) => {
        // Optimistically update the active tab for a snappier UI response
        setActiveSection(newlyClickedSectionValue);

        // Then update the URL
        const params = new URLSearchParams(searchParams?.toString() || '');
        params.set('section', newlyClickedSectionValue);
        router.push(`/${lang}/analysis/${surveyId}?${params.toString()}`, { scroll: false });
    };

    const handleBack = () => {
        router.push(`/${lang}/analysis?selected=${surveyId}`);
    };

    return (
        <div className="p-6">
            <Button variant="ghost" className="mb-4 flex items-center gap-2" onClick={handleBack}>
                <ArrowLeft className="w-4 h-4" />
                {dict.analysis.page.survey.markerGrid.back}
            </Button>
            {dict ? <h1 className="text-2xl font-bold">{dict.analysis.page.title || "Survey Analysis"}</h1> : <Skeleton className="h-8 w-48" />}
            <div className="w-full mt-4">
                <Tabs value={activeSection} onValueChange={handleSectionChange} className="w-full">
                    <TabsList>
                        <TabsTrigger value="markers">{dict.analysis.page.survey.markerGrid.title || "Markers"}</TabsTrigger>
                        <TabsTrigger value="interpretation-summary">{dict.analysis.page.survey.synthesisList.title || "Interpretation Summary"}</TabsTrigger>
                        <TabsTrigger value="wellness-advice">{dict.analysis.page.survey.wellnessAdviceList?.title || "Wellness Advice"}</TabsTrigger>
                        <TabsTrigger value="action-plan">{dict.analysis.page.survey.actionPlanList?.title || "Action Plan"}</TabsTrigger>
                        <TabsTrigger value="doctor-questions">{dict.analysis.page.survey.doctorQuestionsList?.title || "Questions for your doctor"}</TabsTrigger>
                    </TabsList>
                    <TabsContent value="markers" className="space-y-4 mt-4">
                        <MarkersTabContent dict={dict} surveyId={surveyId} />
                    </TabsContent>
                    <TabsContent value="interpretation-summary" className="space-y-4 mt-4">
                        <InterpretationSummaryTabContent dict={dict} surveyId={surveyId} />
                    </TabsContent>
                    <TabsContent value="wellness-advice" className="space-y-4 mt-4">
                        <WellnessAdviceTabContent dict={dict} surveyId={surveyId} />
                    </TabsContent>
                    <TabsContent value="action-plan" className="space-y-4 mt-4">
                        <ActionPlanTabContent dict={dict} surveyId={surveyId} />
                    </TabsContent>
                    <TabsContent value="doctor-questions" className="space-y-4 mt-4">
                        <DoctorQuestionsTabContent dict={dict} surveyId={surveyId} />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
