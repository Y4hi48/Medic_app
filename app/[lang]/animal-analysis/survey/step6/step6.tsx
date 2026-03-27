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

export default function Step6({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [formData, setFormData] = useState({
    medications: "",
    medications_details: "",
    symptoms: "",
    symptoms_details: "",
    allergies: "",
    allergies_details: "",
  });
  const [isFormValid, setIsFormValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Check for required IDs on initialization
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
  }, [router, locale, dict]);

  useEffect(() => {
    // Load saved data if exists
    const savedData = localStorage.getItem("animalAnalysis_step6");
    if (savedData) {
      const parsed = JSON.parse(savedData);

      const savedMedications = findMatchingOption(
        yesNoOptions,
        parsed.medications?.[0],
        "animalAnalysis.survey.step6.options.yesNo",
        dict,
        "yes"
      );

      const savedSymptoms = findMatchingOption(
        yesNoOptions,
        parsed.symptoms?.[0],
        "animalAnalysis.survey.step6.options.yesNo",
        dict,
        "yes"
      );

      const savedAllergies = findMatchingOption(
        yesNoOptions,
        parsed.allergies?.[0],
        "animalAnalysis.survey.step6.options.yesNo",
        dict,
        "yes"
      );

      setFormData({
        medications: savedMedications?.id || "",
        medications_details: !savedMedications || savedMedications.id === "yes" ? parsed.medications[0].fr : "",
        symptoms: savedSymptoms?.id || "",
        symptoms_details: !savedSymptoms || savedSymptoms.id === "yes" ? parsed.symptoms[0].fr : "",
        allergies: savedAllergies?.id || "",
        allergies_details:
          !savedAllergies || savedAllergies.id === "yes"
            ? Array.isArray(parsed.allergies) && parsed.allergies[0]?.fr
              ? parsed.allergies[0].fr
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
      formData.allergies !== "" &&
      (formData.allergies !== "yes" ||
        (formData.allergies === "yes" &&
          formData.allergies_details.trim() !== ""));

    setIsFormValid(isValid);
  }, [formData]);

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
        medications: [{
          en: formData.medications === "yes"
            ? formData.medications_details
            : dict?.animalAnalysis.survey.step6.options.yesNo[formData.medications as keyof typeof dict.animalAnalysis.survey.step6.options.yesNo] || "",
          fr: formData.medications === "yes"
            ? formData.medications_details
            : dict?.animalAnalysis.survey.step6.options.yesNo[formData.medications as keyof typeof dict.animalAnalysis.survey.step6.options.yesNo] || ""
        }],
        symptoms: [{
          en: formData.symptoms === "yes"
            ? formData.symptoms_details
            : dict?.animalAnalysis.survey.step6.options.yesNo[formData.symptoms as keyof typeof dict.animalAnalysis.survey.step6.options.yesNo] || "",
          fr: formData.symptoms === "yes"
            ? formData.symptoms_details
            : dict?.animalAnalysis.survey.step6.options.yesNo[formData.symptoms as keyof typeof dict.animalAnalysis.survey.step6.options.yesNo] || ""
        }],
        allergies: [{
          en: formData.allergies === "yes"
            ? formData.allergies_details
            : dict?.animalAnalysis.survey.step6.options.yesNo[formData.allergies as keyof typeof dict.animalAnalysis.survey.step6.options.yesNo] || "",
          fr: formData.allergies === "yes"
            ? formData.allergies_details
            : dict?.animalAnalysis.survey.step6.options.yesNo[formData.allergies as keyof typeof dict.animalAnalysis.survey.step6.options.yesNo] || ""
        }]
      };

      // Store in LocalStorage
      localStorage.setItem("animalAnalysis_step6", JSON.stringify(formattedData));

      // Send only the string values to the API
      const response = await fetch("/api/animal-survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 6,
          data: {
            medications: formData.medications === "yes"
              ? formData.medications_details
              : dict?.animalAnalysis.survey.step6.options.yesNo[formData.medications as keyof typeof dict.animalAnalysis.survey.step6.options.yesNo] || "",
            symptoms: formData.symptoms === "yes"
              ? formData.symptoms_details
              : dict?.animalAnalysis.survey.step6.options.yesNo[formData.symptoms as keyof typeof dict.animalAnalysis.survey.step6.options.yesNo] || "",
            allergies: formData.allergies === "yes"
              ? formData.allergies_details
              : dict?.animalAnalysis.survey.step6.options.yesNo[formData.allergies as keyof typeof dict.animalAnalysis.survey.step6.options.yesNo] || "",
            status: "IN_PROGRESS"
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      // Collect all data from previous steps
      const step1 = JSON.parse(localStorage.getItem("animalAnalysis_step1") || "{}");
      const step2 = JSON.parse(localStorage.getItem("animalAnalysis_step2") || "{}");
      const step3 = JSON.parse(localStorage.getItem("animalAnalysis_step3") || "{}");
      const step4 = JSON.parse(localStorage.getItem("animalAnalysis_step4") || "{}");
      const step5 = JSON.parse(localStorage.getItem("animalAnalysis_step5") || "{}");

      // Combine all data
      const finalData = {
        ...step1,
        ...step2,
        ...step3,
        ...step4,
        ...step5,
        ...formattedData,
        survey_id,
        lang: locale?.split('-')[0].toLowerCase() || 'fr',
      };

      // Store the final data
      localStorage.setItem("animalAnalysis_finalData", JSON.stringify(finalData));

      // Navigate to survey success page
      router.push(`/${locale}/animal-analysis/survey/success`);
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
            {/* Medications Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.animalAnalysis.survey.step6.medications} <span className="text-red-500">*</span>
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
                      {dict?.animalAnalysis.survey.step6.options.yesNo[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.medications === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.animalAnalysis.survey.step6.medicationsPlaceholder}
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
              <Label className="text-base font-semibold">
                {dict?.animalAnalysis.survey.step6.symptoms} <span className="text-red-500">*</span>
              </Label>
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
                      {dict?.animalAnalysis.survey.step6.options.yesNo[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.symptoms === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.animalAnalysis.survey.step6.symptomsPlaceholder}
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
                {dict?.animalAnalysis.survey.step6.allergies} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                name="allergies"
                required
                disabled={isLoading}
                value={formData.allergies}
                dict={dict}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    allergies: value,
                    allergies_details:
                      value === "yes" ? prev.allergies_details : "",
                  }))
                }
              >
                {yesNoOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`allergies-${option.id}`}
                    />
                    <Label htmlFor={`allergies-${option.id}`}>
                      {dict?.animalAnalysis.survey.step6.options.yesNo[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.allergies === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.animalAnalysis.survey.step6.allergiesPlaceholder}
                    value={formData.allergies_details}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        allergies_details: e.target.value,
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
                onClick={() => router.push(`/${locale}/animal-analysis/survey/step5`)}
              >
                {dict?.animalAnalysis.survey.step6.back}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.animalAnalysis.survey.step6.loading : dict?.animalAnalysis.survey.step6.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
};
