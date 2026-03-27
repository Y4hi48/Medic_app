"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { StepsIndicator } from "@/components/utils/steps-indicator";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

import { Dictionary } from "@/types/dictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { findMatchingOption } from "@/lib/utils/survey-helpers";

type YesNoOption = {
  id: 'none' | 'yes';
  key: 'none' | 'yes';
};

const yesNoOptions: YesNoOption[] = [
  {
    id: "none",
    key: "none"
  },
  {
    id: "yes",
    key: "yes"
  },
];

export default function Step5({ dict, lang }: { dict: Dictionary, lang: ValidLocale }) {

  const router = useRouter();
  const [formData, setFormData] = useState({
    medical_history: "",
    medical_history_details: "",
    family_history: "",
    family_history_details: "",
  });
  const [isFormValid, setIsFormValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => {
    // Load saved data if exists
    const savedData = localStorage.getItem("step5");
    if (savedData) {
      const parsed = JSON.parse(savedData);

      const savedMedicalHistory = findMatchingOption(
        yesNoOptions,
        parsed.antecedents_medicaux?.[0],
        "launchAnalysis.survey.step5.options.yesNo",
        dict,
        "yes"
      );

      const savedFamilyHistory = findMatchingOption(
        yesNoOptions,
        parsed.antecedents_medicaux?.[1],
        "launchAnalysis.survey.step5.options.yesNo",
        dict,
        "yes"
      );

      setFormData({
        medical_history: savedMedicalHistory?.id || "",
        medical_history_details: !savedMedicalHistory || savedMedicalHistory.id === "yes" ? parsed.antecedents_medicaux[0].fr : "",
        family_history: savedFamilyHistory?.id || "",
        family_history_details: !savedFamilyHistory || savedFamilyHistory.id === "yes" ? parsed.antecedents_medicaux[1].fr : "",
      });
    }
  }, [dict]);

  useEffect(() => {
    const survey_id = localStorage.getItem("survey_id");
    const paymentStatus = localStorage.getItem("paymentStatus");
    if (!survey_id) {
      toast.error(dict?.launchAnalysis.survey.errors.missingSurveyId);
      router.push(`/${lang}/analysis/launch-analysis`);
      return;
    }
    if (paymentStatus !== "PAID") {
      toast.error(dict?.launchAnalysis.survey.errors.missingPayment);
      router.push(`/${lang}/analysis/launch-analysis/payment`);
      return;
    }
    const isValid =
      formData.medical_history !== "" &&
      (formData.medical_history !== "yes" ||
        (formData.medical_history === "yes" &&
          formData.medical_history_details.trim() !== "")) &&
      formData.family_history !== "" &&
      (formData.family_history !== "yes" ||
        (formData.family_history === "yes" &&
          formData.family_history_details.trim() !== ""));
    setIsFormValid(isValid);
  }, [formData, dict, router, lang]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid || isLoading) return;

    setIsLoading(true);

    try {
      const survey_id = localStorage.getItem("survey_id");
      if (!survey_id) {
        throw new Error("Missing survey ID");
      }

      // Transform the data to match the template format
      const formattedData = {
        antecedents_medicaux: [
          {
            en: formData.medical_history === "yes"
              ? formData.medical_history_details
              : dict?.launchAnalysis.survey.step5.options.yesNo[formData.medical_history as keyof typeof dict.launchAnalysis.survey.step5.options.yesNo] || "",
            fr: formData.medical_history === "yes"
              ? formData.medical_history_details
              : dict?.launchAnalysis.survey.step5.options.yesNo[formData.medical_history as keyof typeof dict.launchAnalysis.survey.step5.options.yesNo] || ""
          },
          {
            en: formData.family_history === "yes"
              ? formData.family_history_details
              : dict?.launchAnalysis.survey.step5.options.yesNo[formData.family_history as keyof typeof dict.launchAnalysis.survey.step5.options.yesNo] || "",
            fr: formData.family_history === "yes"
              ? formData.family_history_details
              : dict?.launchAnalysis.survey.step5.options.yesNo[formData.family_history as keyof typeof dict.launchAnalysis.survey.step5.options.yesNo] || ""
          }
        ]
      };

      // Store in LocalStorage
      localStorage.setItem("step5", JSON.stringify(formattedData));

      // Send only the string values to the API
      const response = await fetch("/api/survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 5,
          data: {
            antecedents_medicaux: formData.medical_history === "yes"
              ? formData.medical_history_details
              : dict?.launchAnalysis.survey.step5.options.yesNo[formData.medical_history as keyof typeof dict.launchAnalysis.survey.step5.options.yesNo] || "",
            antecedents_familiaux: formData.family_history === "yes"
              ? formData.family_history_details
              : dict?.launchAnalysis.survey.step5.options.yesNo[formData.family_history as keyof typeof dict.launchAnalysis.survey.step5.options.yesNo] || "",
            status: "IN_PROGRESS"
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      router.push(`/${lang}/analysis/launch-analysis/survey/step6`);
    } catch (error) {
      console.error("Error updating survey:", error);
      toast.error(dict?.launchAnalysis.survey.errors.updateFailed);
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 py-8">
      <StepsIndicator dict={dict} isProtectedRoute={true} />

      <Card>
        <CardContent className="mt-4">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Medical History Section */}
            <div className="space-y-4">
              <div className="flex flex-col">
                <Label className="text-base font-semibold">
                  {dict?.launchAnalysis.survey.step5.medicalHistory}
                  <span className="text-red-500">*</span>
                </Label>
                <p className="text-sm text-gray-500">
                  {dict?.launchAnalysis.survey.step5.medicalHistoryDescription}
                </p>
              </div>
              <RadioGroup
                className="space-y-3"
                name="medical_history"
                required
                disabled={isLoading}
                dict={dict}
                value={formData.medical_history}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    medical_history: value,
                    medical_history_details:
                      value === "yes" ? prev.medical_history_details : "",
                  }))
                }
              >
                {yesNoOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`medical-${option.id}`}
                    />
                    <Label htmlFor={`medical-${option.id}`}>
                      {dict?.launchAnalysis.survey.step5.options.yesNo[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.medical_history === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.launchAnalysis.survey.step5.medicalHistoryPlaceholder}
                    value={formData.medical_history_details}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        medical_history_details: e.target.value,
                      }))
                    }
                    required
                    dict={dict}
                  />
                </div>
              )}
            </div>

            {/* Family History Section */}
            <div className="space-y-4">
              <div className="flex flex-col">
                <Label className="text-base font-semibold">
                  {dict?.launchAnalysis.survey.step5.familyHistory}
                  <span className="text-red-500">*</span>
                </Label>
                <p className="text-sm text-gray-500">
                  {dict?.launchAnalysis.survey.step5.familyHistoryDescription}
                </p>
              </div>
              <RadioGroup
                className="space-y-3"
                name="family_history"
                required
                disabled={isLoading}
                value={formData.family_history}
                dict={dict}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    family_history: value,
                    family_history_details:
                      value === "yes" ? prev.family_history_details : "",
                  }))
                }
              >
                {yesNoOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`family-${option.id}`}
                    />
                    <Label htmlFor={`family-${option.id}`}>
                      {dict?.launchAnalysis.survey.step5.options.yesNo[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.family_history === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.launchAnalysis.survey.step5.familyHistoryPlaceholder}
                    value={formData.family_history_details}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        family_history_details: e.target.value,
                      }))
                    }
                    required
                    dict={dict}
                  />
                </div>
              )}
            </div>

            <div className="flex justify-between">
              <Button
                variant="outline"
                type="button"
                onClick={() => router.push(`/${lang}/analysis/launch-analysis/survey/step4`)}
              >
                {dict?.launchAnalysis.survey.step5.back}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.launchAnalysis.survey.step5.loading : dict?.launchAnalysis.survey.step5.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
