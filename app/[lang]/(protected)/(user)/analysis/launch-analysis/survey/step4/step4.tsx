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

type ActivityOption = {
  id: 'none' | 'occasional' | 'moderate' | 'regular' | 'other';
  key: 'none' | 'occasional' | 'moderate' | 'regular' | 'other';
};

type DietOption = {
  id: 'none' | 'yes';
  key: 'none' | 'yes';
};

const activityOptions: ActivityOption[] = [
  {
    id: "none",
    key: "none"
  },
  {
    id: "occasional",
    key: "occasional"
  },
  {
    id: "moderate",
    key: "moderate"
  },
  {
    id: "regular",
    key: "regular"
  },
  {
    id: "other",
    key: "other"
  },
];

const dietOptions: DietOption[] = [
  {
    id: "none",
    key: "none"
  },
  {
    id: "yes",
    key: "yes"
  },
];

export default function Step4({ dict, lang }: { dict: Dictionary, lang: ValidLocale }) {

  const router = useRouter();
  const [formData, setFormData] = useState({
    activity: "",
    activityOther: "",
    diet: "",
    dietDetails: "",
  });
  const [isFormValid, setIsFormValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => {
    // Check payment status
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

    // Load saved data if exists
    const savedData = localStorage.getItem("step4");
    if (savedData) {
      const parsed = JSON.parse(savedData);

      const savedActivity = findMatchingOption(
        activityOptions,
        parsed.physique?.[0],
        "launchAnalysis.survey.step4.options.activity",
        dict
      );

      const savedDiet = findMatchingOption(
        dietOptions,
        parsed.regime?.[0],
        "launchAnalysis.survey.step4.options.diet",
        dict,
        "yes"
      );

      setFormData({
        activity: savedActivity?.id || "",
        activityOther: !savedActivity || savedActivity.id === "other" ? parsed.physique[0].fr : "",
        diet: savedDiet?.id || "",
        dietDetails: !savedDiet || savedDiet.id === "yes" ? parsed.regime[0].fr : "",
      });
    }
  }, [router, dict, lang]);

  useEffect(() => {
    const isValid =
      formData.activity !== "" &&
      (formData.activity !== "other" ||
        (formData.activity === "other" &&
          formData.activityOther.trim() !== "")) &&
      formData.diet !== "" &&
      (formData.diet !== "yes" ||
        (formData.diet === "yes" && formData.dietDetails.trim() !== ""));
    setIsFormValid(isValid);
  }, [formData]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    if (!isFormValid || isLoading) return;

    try {
      const survey_id = localStorage.getItem("survey_id");
      if (!survey_id) {
        throw new Error("Missing survey ID");
      }

      // Transform the data to match the template format
      const formattedData = {
        physique: [{
          en: formData.activity === "other"
            ? formData.activityOther
            : dict?.launchAnalysis.survey.step4.options.activity[formData.activity as keyof typeof dict.launchAnalysis.survey.step4.options.activity] || "",
          fr: formData.activity === "other"
            ? formData.activityOther
            : dict?.launchAnalysis.survey.step4.options.activity[formData.activity as keyof typeof dict.launchAnalysis.survey.step4.options.activity] || ""
        }],
        regime: [{
          en: formData.diet === "yes"
            ? formData.dietDetails
            : dict?.launchAnalysis.survey.step4.options.diet[formData.diet as keyof typeof dict.launchAnalysis.survey.step4.options.diet] || "",
          fr: formData.diet === "yes"
            ? formData.dietDetails
            : dict?.launchAnalysis.survey.step4.options.diet[formData.diet as keyof typeof dict.launchAnalysis.survey.step4.options.diet] || ""
        }]
      };

      // Store in LocalStorage
      localStorage.setItem("step4", JSON.stringify(formattedData));

      // Send data to the API
      const response = await fetch("/api/survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 4,
          data: {
            physique: formData.activity === "other"
              ? formData.activityOther
              : dict?.launchAnalysis.survey.step4.options.activity[formData.activity as keyof typeof dict.launchAnalysis.survey.step4.options.activity] || "",
            regime: formData.diet === "yes"
              ? formData.dietDetails
              : dict?.launchAnalysis.survey.step4.options.diet[formData.diet as keyof typeof dict.launchAnalysis.survey.step4.options.diet] || "",
            status: "IN_PROGRESS"
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      // Navigate to next step
      router.push(`/${lang}/analysis/launch-analysis/survey/step5`);
    } catch (error) {
      console.error("Error in step 4:", error);
      toast.error(dict?.launchAnalysis.survey.errors.updateFailed);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 py-8">
      <StepsIndicator dict={dict} isProtectedRoute={true} />

      <Card>
        <CardContent className="mt-4">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Physical Activity Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.launchAnalysis.survey.step4.activity} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                value={formData.activity}
                required
                disabled={isLoading}
                name="activity"
                dict={dict}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    activity: value,
                    // Reset activityOther when switching away from "other"
                    activityOther: value === "other" ? prev.activityOther : "",
                  }))
                }
              >
                {activityOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`activity-${option.id}`}
                    />
                    <Label htmlFor={`activity-${option.id}`}>
                      {dict?.launchAnalysis.survey.step4.options.activity[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.activity === "other" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.launchAnalysis.survey.step4.activityPlaceholder}
                    value={formData.activityOther}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        activityOther: e.target.value,
                      }))
                    }
                    required
                    dict={dict}
                  />
                </div>
              )}
            </div>

            {/* Diet Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.launchAnalysis.survey.step4.diet} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                value={formData.diet}
                required
                disabled={isLoading}
                name="diet"
                dict={dict}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    diet: value,
                    // Reset dietDetails when switching to "no"
                    dietDetails: value === "yes" ? prev.dietDetails : "",
                  }))
                }
              >
                {dietOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`diet-${option.id}`}
                    />
                    <Label htmlFor={`diet-${option.id}`}>
                      {dict?.launchAnalysis.survey.step4.options.diet[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.diet === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.launchAnalysis.survey.step4.dietPlaceholder}
                    value={formData.dietDetails}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        dietDetails: e.target.value,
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
                onClick={() => router.push(`/${lang}/analysis/launch-analysis/survey/step3`)}
              >
                {dict?.launchAnalysis.survey.step4.back}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.launchAnalysis.survey.step4.loading : dict?.launchAnalysis.survey.step4.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
