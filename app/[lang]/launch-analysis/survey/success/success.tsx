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
import { cleanupData, localStorageKeysToRemove } from '@/app/utils/localStorageCleanup';
import { useServerConfig } from "@/lib/server-config-provider";

interface SurveyData {
  email: string;
  nameandfirstname: string;
  reason?: string;
  age?: number;
  sex?: string;
  height?: number;
  weight?: number;
  smoking?: string;
  alcohol?: string;
  physicalActivity?: string;
  diet?: string;
  medicalHistory?: string;
  familyHistory?: string;
  currentMedications?: string;
  currentSymptoms?: string;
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

function getValueByLanguageTab1(
  data: LanguageData,
  field: string,
  lang: string = 'fr'
): string | null {
  return data?.[field]?.[1]?.[lang] || null;
}

export default function Survey({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [surveyData, setSurveyData] = useState<SurveyData | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { serverConfig, isLoading: isServerConfigLoading } = useServerConfig();
  const hasSubmitted = useRef(false);

  useEffect(() => {
    // Don't run if server config is still loading or if we've already submitted
    if (isServerConfigLoading || hasSubmitted.current) return;

    const submitSurvey = async () => {
      try {
        hasSubmitted.current = true; // Prevent multiple submissions
        setIsSubmitting(true);

        // Get necessary IDs from LocalStorage
        const survey_id = localStorage.getItem("survey_id");
        const finalDataStr = localStorage.getItem("finalData");
        const personalInfoStr = localStorage.getItem("personalInfo");

        if (!survey_id) {
          console.error("Missing survey ID");
          toast.error(dict?.launchAnalysis.survey.success.errors.missingIds);
          router.push(`/${locale}/launch-analysis`);
          return;
        }

        if (!finalDataStr) {
          console.error("Missing survey data");
          toast.error(dict?.launchAnalysis.survey.success.errors.missingData);
          router.push(`/${locale}/launch-analysis`);
          return;
        }

        if (!personalInfoStr) {
          toast.error(dict?.launchAnalysis.survey.success.errors.missingPersonalInfo);
          router.push(`/${locale}/launch-analysis/personal-info`);
          return;
        }

        const finalData = JSON.parse(finalDataStr);
        const personalInfo = JSON.parse(personalInfoStr);

        // Set survey data for display
        setSurveyData({
          email: personalInfo.email,
          nameandfirstname: personalInfo.nameandfirstname,
          reason: getValueByLanguage(finalData, 'raison', locale) || 'N/A' as string,
          age: finalData.age,
          sex: getValueByLanguage(finalData, 'sexe', locale) || 'N/A' as string,
          height: finalData.taille,
          weight: finalData.poids,
          smoking: getValueByLanguage(finalData, 'fume', locale) || 'N/A' as string,
          alcohol: getValueByLanguage(finalData, 'alcool', locale) || 'N/A' as string,
          physicalActivity: getValueByLanguage(finalData, 'physique', locale) || 'N/A' as string,
          diet: getValueByLanguage(finalData, 'regime', locale) || 'N/A' as string,
          medicalHistory: getValueByLanguage(finalData, 'antecedents_medicaux', locale) || 'N/A' as string,
          familyHistory: getValueByLanguageTab1(finalData, 'histoireFamiliale', locale) || 'N/A' as string,
          currentMedications: getValueByLanguage(finalData, 'medicament_en_cours', locale) || 'N/A' as string,
          currentSymptoms: getValueByLanguage(finalData, 'symptomes_actuels', locale) || 'N/A' as string,
          allergies: getValueByLanguage(finalData, 'allergie', locale) || 'N/A' as string
        });

        // Submit the final data
        const submitResponse = await fetch("/api/survey/submit", {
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
        console.log("Survey submission result:", {
          survey_id,
          success: submitResult.success
        });

        if (submitResult.success) {
          // Start the analysis
          // Filter out the header, footer, and prompt fields
          const filteredData = { ...submitResult.data };

          // Remove unnecessary fields
          delete filteredData.header;
          delete filteredData.footer;
          delete filteredData.prompt;

          // If json_data exists, parse it, remove the fields, and stringify it back
          if (filteredData.json_data && typeof filteredData.json_data === 'string') {
            try {
              const jsonData = JSON.parse(filteredData.json_data);
              delete jsonData.header;
              delete jsonData.footer;
              delete jsonData.prompt;
              filteredData.json_data = JSON.stringify(jsonData);
            } catch {
              // If parsing fails, continue with the original json_data
            }
          }

          fetch("/api/survey/traitment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...filteredData,
              survey_id,
              lang: locale.split('-')[0].toLowerCase(),
              server: serverConfig,
            })
          })
            .then((response) => response.json())
            .catch(() => {
              // Silent fail - we don't want to block the user flow if this fails
              // The backend will log the error
            });

          // Show success message
          toast.success(dict?.launchAnalysis.survey.success.messages.success);

          // Wait a bit before clearing storage to ensure data is displayed
          setTimeout(() => {
            cleanupData(localStorageKeysToRemove);
          }, 2000);
        } else {
          throw new Error("Failed to submit survey");
        }
      } catch {
        hasSubmitted.current = false; // Allow retry on error
        toast.error(dict?.launchAnalysis.survey.success.errors.submission);
        router.push(`/${locale}/launch-analysis`);
      } finally {
        setIsSubmitting(false);
      }
    };

    submitSurvey();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, locale, dict, isServerConfigLoading]);

  if (isSubmitting || !surveyData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="text-lg font-medium">
          {dict?.launchAnalysis.survey.success.submitting.title}
        </p>
        <p className="text-sm text-muted-foreground">
          {dict?.launchAnalysis.survey.success.submitting.description}
        </p>
      </div>
    );
  }

  // Load all steps data from LocalStorage
  const step1Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("step1") || "{}");
    } catch (e) {
      console.error("Error parsing step1 data:", e);
      return {};
    }
  })();
  const step2Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("step2") || "{}");
    } catch (e) {
      console.error("Error parsing step2 data:", e);
      return {};
    }
  })();
  const step3Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("step3") || "{}");
    } catch (e) {
      console.error("Error parsing step3 data:", e);
      return {};
    }
  })();
  const step4Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("step4") || "{}");
    } catch (e) {
      console.error("Error parsing step4 data:", e);
      return {};
    }
  })();
  const step5Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("step5") || "{}");
    } catch (e) {
      console.error("Error parsing step5 data:", e);
      return {};
    }
  })();
  const step6Data = (() => {
    try {
      return JSON.parse(localStorage.getItem("step6") || "{}");
    } catch (e) {
      console.error("Error parsing step6 data:", e);
      return {};
    }
  })();

  // Format the data for display
  const formattedData = {
    personalInfo: {
      reason: step1Data?.raison?.[0]?.[locale] || step1Data?.raison?.[0]?.fr || step1Data?.raison?.[0]?.en || "N/A",
      age: step2Data?.age || "N/A",
      sex: step1Data?.sexe?.[0]?.[locale] || step1Data?.sexe?.[0]?.fr || step1Data?.sexe?.[0]?.en || "N/A",
      height: step2Data?.taille ? `${step2Data.unit_taille === "cm" ? step2Data.taille : step2Data.taille.toString().split(".")[0] + " ft " + step2Data.taille.toString().split(".")[1] + " in"}` : "N/A",
      weight: step2Data?.poids ? `${step2Data.poids}` : "N/A",
      unit_height: step2Data?.unit_taille || "N/A",
      unit_weight: step2Data?.unit_poids || "N/A",
    },
    lifestyle: {
      smoking: step3Data?.fume?.[0]?.[locale] || step3Data?.fume?.[0]?.fr || step3Data?.fume?.[0]?.en || "N/A",
      alcohol: step3Data?.alcool?.[0]?.[locale] || step3Data?.alcool?.[0]?.fr || step3Data?.alcool?.[0]?.en || "N/A",
      activity: step4Data?.physique?.[0]?.[locale] || step4Data?.physique?.[0]?.fr || step4Data?.physique?.[0]?.en || "N/A",
      diet: step4Data?.regime?.[0]?.[locale] || step4Data?.regime?.[0]?.fr || step4Data?.regime?.[0]?.en || "N/A",
    },
    health: {
      medicalHistory: step5Data?.antecedents_medicaux?.[0]?.[locale] || step5Data?.antecedents_medicaux?.[0]?.fr || step5Data?.antecedents_medicaux?.[0]?.en || "N/A",
      familyHistory: step5Data?.antecedents_medicaux?.[1]?.[locale] || step5Data?.antecedents_medicaux?.[1]?.fr || step5Data?.antecedents_medicaux?.[1]?.en || "N/A",
      medications: step6Data?.medicament_en_cours?.[0]?.[locale] || step6Data?.medicament_en_cours?.[0]?.fr || step6Data?.medicament_en_cours?.[0]?.en || "N/A",
      symptoms: step6Data?.symptomes_actuels?.[0]?.[locale] || step6Data?.symptomes_actuels?.[0]?.fr || step6Data?.symptomes_actuels?.[0]?.en || "N/A",
      allergie: step6Data?.allergie?.[0]?.[locale] || step6Data?.allergie?.[0]?.fr || step6Data?.allergie?.[0]?.en || "N/A",
    },
  };

  return (
    <>
      <Card className="bg-card-survey border-border-card-survey border-4">
        <CardHeader>
          <CardTitle>{dict?.launchAnalysis.survey.success.title}</CardTitle>
          <CardDescription>
            {dict?.launchAnalysis.survey.success.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="space-y-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-medium">{dict?.launchAnalysis.survey.success.personalInfo.title}</h3>
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.personalInfo.reason}:</span> {formattedData.personalInfo.reason}</p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.personalInfo.age}:</span> {formattedData.personalInfo.age}</p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.personalInfo.sex}:</span> {formattedData.personalInfo.sex}</p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.personalInfo.height}:</span> {formattedData.personalInfo.height} {formattedData.personalInfo.unit_height === "cm" && formattedData.personalInfo.unit_height} </p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.personalInfo.weight}:</span> {formattedData.personalInfo.weight} {formattedData.personalInfo.unit_weight} </p>
                </div>
              </div>

              <div>
                <h3 className="font-medium">{dict?.launchAnalysis.survey.success.lifestyle.title}</h3>
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.lifestyle.smoking}:</span> {formattedData.lifestyle.smoking}</p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.lifestyle.alcohol}:</span> {formattedData.lifestyle.alcohol}</p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.lifestyle.activity}:</span> {formattedData.lifestyle.activity}</p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.lifestyle.diet}:</span> {formattedData.lifestyle.diet}</p>
                </div>
              </div>

              <div>
                <h3 className="font-medium">{dict?.launchAnalysis.survey.success.health.title}</h3>
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.health.medicalHistory}:</span> {formattedData.health.medicalHistory}</p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.health.familyHistory}:</span> {formattedData.health.familyHistory}</p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.health.medications}:</span> {formattedData.health.medications}</p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.health.symptoms}:</span> {formattedData.health.symptoms}</p>
                  <p><span className="font-bold">{dict?.launchAnalysis.survey.success.health.allergie}:</span> {formattedData.health.allergie}</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-medium">{dict?.launchAnalysis.survey.success.nextStep}</h3>
              <p className="text-sm text-muted-foreground">
                {dict?.launchAnalysis.survey.success.nextStepDescription}
              </p>
            </div>

            <div className="flex justify-end">
              <Button onClick={() => router.push(`http://${process.env.NEXT_PUBLIC_BACK_URL}`)}>
                {dict?.launchAnalysis.survey.success.submit}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
};
