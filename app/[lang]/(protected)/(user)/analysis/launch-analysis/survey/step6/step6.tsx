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

export default function Step6({ dict, lang }: { dict: Dictionary, lang: ValidLocale }) {

  const router = useRouter();
  const [formData, setFormData] = useState({
    medications: "",
    medications_details: "",
    symptoms: "",
    symptoms_details: "",
    allergie: "",
    allergie_details: "",
  });
  const [isFormValid, setIsFormValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Check for required IDs on initialization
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
  }, [router, dict, lang]);

  useEffect(() => {
    // Load saved data if exists
    const savedData = localStorage.getItem("step6");
    if (savedData) {
      const parsed = JSON.parse(savedData);

      const savedMedications = findMatchingOption(
        yesNoOptions,
        parsed.medicament_en_cours?.[0],
        "launchAnalysis.survey.step6.options.yesNo",
        dict,
        "yes"
      );

      const savedSymptoms = findMatchingOption(
        yesNoOptions,
        parsed.symptomes_actuels?.[0],
        "launchAnalysis.survey.step6.options.yesNo",
        dict,
        "yes"
      );

      const savedAllergie = findMatchingOption(
        yesNoOptions,
        parsed.allergie?.[0],
        "launchAnalysis.survey.step6.options.yesNo",
        dict,
        "yes"
      );

      setFormData({
        medications: savedMedications?.id || "",
        medications_details: !savedMedications || savedMedications.id === "yes" ? parsed.medicament_en_cours[0].fr : "",
        symptoms: savedSymptoms?.id || "",
        symptoms_details: !savedSymptoms || savedSymptoms.id === "yes" ? parsed.symptomes_actuels[0].fr : "",
        allergie: savedAllergie?.id || "",
        allergie_details:
          !savedAllergie || savedAllergie.id === "yes"
            ? Array.isArray(parsed.allergie) && parsed.allergie[0]?.fr
              ? parsed.allergie[0].fr
              : ""
            : "",
      });
    }
  }, [dict]);

  useEffect(() => {
    const isValid =
      formData.medications !== "" &&
      (formData.medications !== "yes" ||
        (formData.medications === "yes" &&
          formData.medications_details.trim() !== "")) &&
      formData.symptoms !== "" &&
      (formData.symptoms !== "yes" ||
        (formData.symptoms === "yes" &&
          formData.symptoms_details.trim() !== "")) &&
      formData.allergie !== "" &&
      (formData.allergie !== "yes" ||
        (formData.allergie === "yes" &&
          formData.allergie_details.trim() !== ""));

    setIsFormValid(isValid);
  }, [formData]);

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
        medicament_en_cours: [{
          en: formData.medications === "yes"
            ? formData.medications_details
            : dict?.launchAnalysis.survey.step6.options.yesNo[formData.medications as keyof typeof dict.launchAnalysis.survey.step6.options.yesNo] || "",
          fr: formData.medications === "yes"
            ? formData.medications_details
            : dict?.launchAnalysis.survey.step6.options.yesNo[formData.medications as keyof typeof dict.launchAnalysis.survey.step6.options.yesNo] || ""
        }],
        symptomes_actuels: [{
          en: formData.symptoms === "yes"
            ? formData.symptoms_details
            : dict?.launchAnalysis.survey.step6.options.yesNo[formData.symptoms as keyof typeof dict.launchAnalysis.survey.step6.options.yesNo] || "",
          fr: formData.symptoms === "yes"
            ? formData.symptoms_details
            : dict?.launchAnalysis.survey.step6.options.yesNo[formData.symptoms as keyof typeof dict.launchAnalysis.survey.step6.options.yesNo] || ""
        }],
        allergie: [{
          en: formData.allergie === "yes"
            ? formData.allergie_details
            : dict?.launchAnalysis.survey.step6.options.yesNo[formData.allergie as keyof typeof dict.launchAnalysis.survey.step6.options.yesNo] || "",
          fr: formData.allergie === "yes"
            ? formData.allergie_details
            : dict?.launchAnalysis.survey.step6.options.yesNo[formData.allergie as keyof typeof dict.launchAnalysis.survey.step6.options.yesNo] || ""
        }]
      };

      // Store in LocalStorage
      localStorage.setItem("step6", JSON.stringify(formattedData));

      // Send only the string values to the API
      const response = await fetch("/api/survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 6,
          data: {
            medicament_en_cours: formData.medications === "yes"
              ? formData.medications_details
              : dict?.launchAnalysis.survey.step6.options.yesNo[formData.medications as keyof typeof dict.launchAnalysis.survey.step6.options.yesNo] || "",
            symptomes_actuels: formData.symptoms === "yes"
              ? formData.symptoms_details
              : dict?.launchAnalysis.survey.step6.options.yesNo[formData.symptoms as keyof typeof dict.launchAnalysis.survey.step6.options.yesNo] || "",
            allergie: formData.allergie === "yes"
              ? formData.allergie_details
              : dict?.launchAnalysis.survey.step6.options.yesNo[formData.allergie as keyof typeof dict.launchAnalysis.survey.step6.options.yesNo] || "",
            status: "IN_PROGRESS"
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      // Collect all data from previous steps
      const step1 = JSON.parse(localStorage.getItem("step1") || "{}");
      const step2 = JSON.parse(localStorage.getItem("step2") || "{}");
      const step3 = JSON.parse(localStorage.getItem("step3") || "{}");
      const step4 = JSON.parse(localStorage.getItem("step4") || "{}");
      const step5 = JSON.parse(localStorage.getItem("step5") || "{}");

      // Combine all data
      const finalData = {
        ...step1,
        ...step2,
        ...step3,
        ...step4,
        ...step5,
        ...formattedData,
        survey_id,
        lang: lang,
      };

      // Store the final data
      localStorage.setItem("finalData", JSON.stringify(finalData));

      // Navigate to survey success page
      router.push(`/${lang}/analysis/launch-analysis/survey/success`);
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
            {/* Medications Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.launchAnalysis.survey.step6.medications} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                name="medications"
                required
                disabled={isLoading}
                value={formData.medications}
                dict={dict}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    medications: value,
                    medications_details:
                      value === "yes" ? prev.medications_details : "",
                  }))
                }
              >
                {yesNoOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`medications-${option.id}`}
                    />
                    <Label htmlFor={`medications-${option.id}`}>
                      {dict?.launchAnalysis.survey.step6.options.yesNo[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.medications === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.launchAnalysis.survey.step6.medicationsPlaceholder}
                    value={formData.medications_details}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        medications_details: e.target.value,
                      }))
                    }
                    required
                    dict={dict}
                  />
                </div>
              )}
            </div>

            {/* Current Symptoms Section */}
            <div className="space-y-4">
              <div className="flex flex-col">
                <Label className="text-base font-semibold">
                  {dict?.launchAnalysis.survey.step6.symptoms} <span className="text-red-500">*</span>
                </Label>
                <p className="text-sm text-gray-500">
                  {dict?.launchAnalysis.survey.step6.symptomsDescription}
                </p>
              </div>
              <RadioGroup
                className="space-y-3"
                name="symptoms"
                required
                disabled={isLoading}
                value={formData.symptoms}
                dict={dict}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    symptoms: value,
                    symptoms_details:
                      value === "yes" ? prev.symptoms_details : "",
                  }))
                }
              >
                {yesNoOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`symptoms-${option.id}`}
                    />
                    <Label htmlFor={`symptoms-${option.id}`}>
                      {dict?.launchAnalysis.survey.step6.options.yesNo[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.symptoms === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.launchAnalysis.survey.step6.symptomsPlaceholder}
                    value={formData.symptoms_details}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        symptoms_details: e.target.value,
                      }))
                    }
                    required
                    dict={dict}
                  />
                </div>
              )}
            </div>

            {/* Allergie Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.launchAnalysis.survey.step6.allergie} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                name="allergie"
                required
                disabled={isLoading}
                value={formData.allergie}
                dict={dict}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    allergie: value,
                    allergie_details:
                      value === "yes" ? prev.allergie_details : "",
                  }))
                }
              >
                {yesNoOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`allergie-${option.id}`}
                    />
                    <Label htmlFor={`allergie-${option.id}`}>
                      {dict?.launchAnalysis.survey.step6.options.yesNo[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.allergie === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.launchAnalysis.survey.step6.allergiePlaceholder}
                    value={formData.allergie_details}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        allergie_details: e.target.value,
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
                onClick={() => router.push(`/${lang}/analysis/launch-analysis/survey/step5`)}
              >
                {dict?.launchAnalysis.survey.step6.back}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.launchAnalysis.survey.step6.loading : dict?.launchAnalysis.survey.step6.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
