"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useLanguage } from "@/lib/lang/language-provider";
import { Dictionary } from "@/types/dictionary";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { findMatchingOption } from "@/lib/utils/survey-helpers";
import { AnimalStepsIndicator } from "@/components/utils/animal-steps-indicator";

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

export default function Step5({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [formData, setFormData] = useState({
    medicalHistory: "",
    medicalHistoryDetails: ""
  });
  const [isFormValid, setIsFormValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => {
    // Load saved data if exists
    const savedData = localStorage.getItem("animalAnalysis_step5");
    if (savedData) {
      const parsed = JSON.parse(savedData);

      const savedMedicalHistory = findMatchingOption(
        yesNoOptions,
        parsed.medicalHistory?.[0],
        "animalAnalysis.survey.step5.options.yesNo",
        dict,
        "yes"
      );

      setFormData({
        medicalHistory: savedMedicalHistory?.id || "",
        medicalHistoryDetails: !savedMedicalHistory || savedMedicalHistory.id === "yes" ? parsed.medicalHistory[0].fr : "",
      });
    }
  }, [dict]);

  useEffect(() => {
    const survey_id = localStorage.getItem("animalAnalysis_survey_id");
    const paymentStatus = localStorage.getItem("animalAnalysis_paymentStatus");
    if (!survey_id) {
      toast.error(dict?.animalAnalysis.survey.errors.missingSurveyId);
      router.push(`/${locale}/animal-analysis`);
      return;
    }
    if (paymentStatus !== "PAID") {
      toast.error(dict?.animalAnalysis.survey.errors.missingPayment);
      router.push(`/${locale}/animal-analysis/payment`);
      return;
    }
    const isValid =
      formData.medicalHistory !== "" &&
      (formData.medicalHistory !== "yes" ||
        (formData.medicalHistory === "yes" &&
          formData.medicalHistoryDetails.trim() !== ""));
    setIsFormValid(isValid);
  }, [formData, locale, dict, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid || isLoading) return;

    setIsLoading(true);

    try {
      const survey_id = localStorage.getItem("animalAnalysis_survey_id");
      if (!survey_id) {
        throw new Error("Missing survey ID");
      }

      // Transform the data to match the template format
      const formattedData = {
        medicalHistory: [
          {
            en: formData.medicalHistory === "yes"
              ? formData.medicalHistoryDetails
              : dict?.animalAnalysis.survey.step5.options.yesNo[formData.medicalHistory as keyof typeof dict.animalAnalysis.survey.step5.options.yesNo] || "",
            fr: formData.medicalHistory === "yes"
              ? formData.medicalHistoryDetails
              : dict?.animalAnalysis.survey.step5.options.yesNo[formData.medicalHistory as keyof typeof dict.animalAnalysis.survey.step5.options.yesNo] || ""
          },
        ]
      };

      // Store in LocalStorage
      localStorage.setItem("animalAnalysis_step5", JSON.stringify(formattedData));

      // Send only the string values to the API
      const response = await fetch("/api/animal-survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 5,
          data: {
            medicalHistory: formData.medicalHistory === "yes"
              ? formData.medicalHistoryDetails
              : dict?.animalAnalysis.survey.step5.options.yesNo[formData.medicalHistory as keyof typeof dict.animalAnalysis.survey.step5.options.yesNo] || "",
            status: "IN_PROGRESS"
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      router.push(`/${locale}/animal-analysis/survey/step6`);
    } catch (error) {
      console.error("Error updating survey:", error);
      toast.error(dict?.animalAnalysis.survey.errors.updateFailed);
      setIsLoading(false);
    }
  };

  return (
    <>
      <AnimalStepsIndicator dict={dict} />
      <Card className="bg-card-survey border-border-card-survey border-4">
        <CardContent className="mt-4">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Medical History Section */}
            <div className="space-y-4">
              <div className="flex flex-col">
                <Label className="text-base font-semibold">
                  {dict?.animalAnalysis.survey.step5.medicalHistory}
                  <span className="text-red-500">*</span>
                </Label>
                <p className="text-sm text-gray-500">
                  {dict?.animalAnalysis.survey.step5.medicalHistoryDescription}
                </p>
              </div>
              <RadioGroup
                className="space-y-3"
                name="medical_history"
                required
                disabled={isLoading}
                dict={dict}
                value={formData.medicalHistory}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    medicalHistory: value,
                    medicalHistoryDetails:
                      value === "yes" ? prev.medicalHistoryDetails : "",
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
                      {dict?.animalAnalysis.survey.step5.options.yesNo[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.medicalHistory === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.animalAnalysis.survey.step5.medicalHistoryPlaceholder}
                    value={formData.medicalHistoryDetails}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        medicalHistoryDetails: e.target.value,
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
                onClick={() => router.push(`/${locale}/animal-analysis/survey/step4`)}
              >
                {dict?.animalAnalysis.survey.step5.back}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.animalAnalysis.survey.step5.loading : dict?.animalAnalysis.survey.step5.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
};
