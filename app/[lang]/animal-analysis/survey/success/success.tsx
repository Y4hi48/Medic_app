"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/lang/language-provider";
import { Dictionary } from "@/types/dictionary";
import { cleanupData, animalAnalysisLocalStorageKeysToRemove } from '@/app/utils/localStorageCleanup';

interface SurveyData {
  email: string;
  nameandfirstname: string;
  animal?: string;
  race?: string;
  reason?: string;
  sex?: string;
  age?: number;
  weight?: number;
  unit_weight?: string;
  lifestyle?: string;
  activity?: string;
  diet?: string;
  medicalHistory?: string;
  medications?: string;
  symptoms?: string;
  allergies?: string;
}

type LanguageData = {
  [key: string]: { [lang: string]: string }[] | undefined;
};

function getValueByLanguage(
  data: LanguageData,
  field: string,
  lang: string = 'fr'
): string | null {
  return data?.[field]?.[0]?.[lang] || null;
}

export default function Survey({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [surveyData, setSurveyData] = useState<SurveyData | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasSubmitted = useRef(false);

  useEffect(() => {
    // Don't run if we've already submitted
    if (hasSubmitted.current) return;
    const submitSurvey = async () => {
      try {
        hasSubmitted.current = true; // Prevent multiple submissions
        setIsSubmitting(true);

        // Get necessary IDs from LocalStorage
        const survey_id = localStorage.getItem("animalAnalysis_survey_id");
        const finalDataStr = localStorage.getItem("animalAnalysis_finalData");
        const personalInfoStr = localStorage.getItem("animalAnalysis_personalInfo");

        if (!survey_id) {
          console.error("Missing survey ID");
          toast.error(dict?.animalAnalysis.survey.success.errors.missingIds);
          router.push(`/${locale}/animal-analysis`);
          return;
        }

        if (!finalDataStr) {
          console.error("Missing survey data");
          toast.error(dict?.animalAnalysis.survey.success.errors.missingData);
          router.push(`/${locale}/animal-analysis`);
          return;
        }

        if (!personalInfoStr) {
          toast.error(dict?.animalAnalysis.survey.success.errors.missingPersonalInfo);
          router.push(`/${locale}/animal-analysis/personal-info`);
          return;
        }

        const finalData = JSON.parse(finalDataStr);
        const personalInfo = JSON.parse(personalInfoStr);

        // Set survey data for display
        setSurveyData({
          email: personalInfo.email,
          nameandfirstname: personalInfo.nameandfirstname,
          animal: getValueByLanguage(finalData, 'animal', locale) || 'N/A' as string,
          race: finalData.race,
          reason: getValueByLanguage(finalData, 'reason', locale) || 'N/A' as string,
          age: finalData.age,
          sex: getValueByLanguage(finalData, 'sex', locale) || 'N/A' as string,
          weight: finalData.weight,
          unit_weight: finalData.unit_weight,
          lifestyle: getValueByLanguage(finalData, 'lifestyle', locale) || 'N/A' as string,
          activity: getValueByLanguage(finalData, 'activity', locale) || 'N/A' as string,
          diet: getValueByLanguage(finalData, 'diet', locale) || 'N/A' as string,
          medicalHistory: getValueByLanguage(finalData, 'medicalHistory', locale) || 'N/A' as string,
          medications: getValueByLanguage(finalData, 'medications', locale) || 'N/A' as string,
          symptoms: getValueByLanguage(finalData, 'symptoms', locale) || 'N/A' as string,
          allergies: getValueByLanguage(finalData, 'allergies', locale) || 'N/A' as string
        });

        // Submit the final data
        const submitResponse = await fetch("/api/animal-survey/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...finalData,
            survey_id
          }),
        });

        if (!submitResponse.ok) {
          throw new Error("Failed to submit survey");
        }

        const submitResult = await submitResponse.json();
        console.log("Survey submission result:", JSON.stringify({
          ...submitResult.data,
          survey_id,
        }));

        if (submitResult.success) {
          // Start the analysis

          fetch("/api/animal-survey/traitment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...submitResult.data,
              survey_id,
            })
          })
            .then((response) => response.json())
            .then((data) => console.log(data))
            .catch((error) => console.error("Error submitting survey data:", error));

          // Show success message
          toast.success(dict?.animalAnalysis.survey.success.messages.success);

          // Wait a bit before clearing storage to ensure data is displayed
          setTimeout(() => {
            cleanupData(animalAnalysisLocalStorageKeysToRemove);
          }, 2000);
        } else {
          throw new Error("Failed to submit survey");
        }
      } catch (error) {
        console.error("Error submitting survey:", error);
        hasSubmitted.current = false; // Allow retry on error
        toast.error(dict?.animalAnalysis.survey.success.errors.submission);
        // router.push(`/${locale}/animal-analysis`);
      } finally {
        setIsSubmitting(false);
      }
    };

    submitSurvey();
  }, [router, locale, dict]);

  if (isSubmitting || !surveyData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="text-lg font-medium">
          {dict?.animalAnalysis.survey.success.submitting.title}
        </p>
        <p className="text-sm text-muted-foreground">
          {dict?.animalAnalysis.survey.success.submitting.description}
        </p>
      </div>
    );
  }

  // Load all steps data from LocalStorage
  const step1Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("animalAnalysis_step1") || "{}");
    } catch (e) {
      console.error("Error parsing step1 data:", e);
      return {};
    }
  })();
  const step2Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("animalAnalysis_step2") || "{}");
    } catch (e) {
      console.error("Error parsing step2 data:", e);
      return {};
    }
  })();
  const step3Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("animalAnalysis_step3") || "{}");
    } catch (e) {
      console.error("Error parsing step3 data:", e);
      return {};
    }
  })();
  const step4Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("animalAnalysis_step4") || "{}");
    } catch (e) {
      console.error("Error parsing step4 data:", e);
      return {};
    }
  })();
  const step5Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("animalAnalysis_step5") || "{}");
    } catch (e) {
      console.error("Error parsing step5 data:", e);
      return {};
    }
  })();
  const step6Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("animalAnalysis_step6") || "{}");
    } catch (e) {
      console.error("Error parsing step6 data:", e);
      return {};
    }
  })();

  // Format the data for display
  const formattedData = {
    personalInfo: {
      animal: step1Data?.animal?.[0]?.[locale] || step1Data?.animal?.[0]?.fr || step1Data?.animal?.[0]?.en || "N/A",
      race: step1Data?.race || "N/A",
      reason: step2Data?.reason?.[0]?.[locale] || step2Data?.reason?.[0]?.fr || step2Data?.reason?.[0]?.en || "N/A",
      sex: step2Data?.sex?.[0]?.[locale] || step2Data?.sex?.[0]?.fr || step2Data?.sex?.[0]?.en || "N/A",
      age: step3Data?.age || "N/A",
      weight: step3Data?.weight ? `${step3Data.weight}` : "N/A",
      unit_weight: step3Data?.unit_weight || "N/A",
    },
    lifestyle: {
      lifestyle: step4Data?.lifestyle?.[0]?.[locale] || step4Data?.lifestyle?.[0]?.fr || step4Data?.lifestyle?.[0]?.en || "N/A",
      activity: step4Data?.activity?.[0]?.[locale] || step4Data?.activity?.[0]?.fr || step4Data?.activity?.[0]?.en || "N/A",
      diet: step4Data?.diet?.[0]?.[locale] || step4Data?.diet?.[0]?.fr || step4Data?.diet?.[0]?.en || "N/A",
    },
    health: {
      medicalHistory: step5Data?.medicalHistory?.[0]?.[locale] || step5Data?.medicalHistory?.[0]?.fr || step5Data?.medicalHistory?.[0]?.en || "N/A",
      medications: step6Data?.medications?.[0]?.[locale] || step6Data?.medications?.[0]?.fr || step6Data?.medications?.[0]?.en || "N/A",
      symptoms: step6Data?.symptoms?.[0]?.[locale] || step6Data?.symptoms?.[0]?.fr || step6Data?.symptoms?.[0]?.en || "N/A",
      allergies: step6Data?.allergies?.[0]?.[locale] || step6Data?.allergies?.[0]?.fr || step6Data?.allergies?.[0]?.en || "N/A",
    },
  };

  return (
    <>
      <Card className="bg-card-survey border-border-card-survey border-4">
        <CardHeader>
          <CardTitle>{dict?.animalAnalysis.survey.success.title}</CardTitle>
          <CardDescription>
            {dict?.animalAnalysis.survey.success.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="space-y-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-medium">{dict?.animalAnalysis.survey.success.personalInfo.title}</h3>
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.personalInfo.animal}:</span> {formattedData.personalInfo.animal}</p>
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.personalInfo.race}:</span> {formattedData.personalInfo.race}</p>
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.personalInfo.reason}:</span> {formattedData.personalInfo.reason}</p>
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.personalInfo.age}:</span> {formattedData.personalInfo.age}</p>
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.personalInfo.sex}:</span> {formattedData.personalInfo.sex}</p>
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.personalInfo.weight}:</span> {formattedData.personalInfo.weight} {formattedData.personalInfo.unit_weight} </p>
                </div>
              </div>

              <div>
                <h3 className="font-medium">{dict?.animalAnalysis.survey.success.lifestyle.title}</h3>
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.lifestyle.lifestyle}:</span> {formattedData.lifestyle.lifestyle}</p>
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.lifestyle.activity}:</span> {formattedData.lifestyle.activity}</p>
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.lifestyle.diet}:</span> {formattedData.lifestyle.diet}</p>
                </div>
              </div>

              <div>
                <h3 className="font-medium">{dict?.animalAnalysis.survey.success.health.title}</h3>
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.health.medicalHistory}:</span> {formattedData.health.medicalHistory}</p>
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.health.medications}:</span> {formattedData.health.medications}</p>
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.health.symptoms}:</span> {formattedData.health.symptoms}</p>
                  <p><span className="font-bold">{dict?.animalAnalysis.survey.success.health.allergie}:</span> {formattedData.health.allergies}</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-medium">{dict?.animalAnalysis.survey.success.nextStep}</h3>
              <p className="text-sm text-muted-foreground">
                {dict?.animalAnalysis.survey.success.nextStepDescription}
              </p>
            </div>

            <div className="flex justify-end">
              <Button onClick={() => router.push(`http://${process.env.NEXT_PUBLIC_BACK_URL}`)}>
                {dict?.animalAnalysis.survey.success.submit}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
};
