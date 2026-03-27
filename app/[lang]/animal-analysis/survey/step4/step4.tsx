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

type LifestyleOption = {
  id: 'indoor' | 'mixed' | 'outdoor' | 'other';
  key: 'indoor' | 'mixed' | 'outdoor' | 'other';
};

type ActivityOption = {
  id: 'sedentary' | 'moderate' | 'active' | 'work' | 'other';
  key: 'sedentary' | 'moderate' | 'active' | 'work' | 'other';
};

type DietOption = {
  id: 'none' | 'yes';
  key: 'none' | 'yes';
};
const lifestyleOptions: LifestyleOption[] = [
  {
    id: "indoor",
    key: "indoor"
  },
  {
    id: "mixed",
    key: "mixed"
  },
  {
    id: "outdoor",
    key: "outdoor"
  },
  {
    id: "other",
    key: "other"
  },
];

const activityOptions: ActivityOption[] = [
  {
    id: "sedentary",
    key: "sedentary"
  },
  {
    id: "moderate",
    key: "moderate"
  },
  {
    id: "active",
    key: "active"
  },
  {
    id: "work",
    key: "work"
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

export default function Step4({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();

  const router = useRouter();
  const [formData, setFormData] = useState({
    lifestyle: "",
    lifestyleOther: "",
    activity: "",
    activityOther: "",
    diet: "",
    dietDetails: "",
  });
  const [isFormValid, setIsFormValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => {
    // Check payment status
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

    // Load saved data if exists
    const savedData = localStorage.getItem("animalAnalysis_step4");
    if (savedData) {
      const parsed = JSON.parse(savedData);

      const savedLifestyle = findMatchingOption(
        lifestyleOptions,
        parsed.lifestyle?.[0],
        "animalAnalysis.survey.step4.options.lifestyle",
        dict
      );

      const savedActivity = findMatchingOption(
        activityOptions,
        parsed.activity?.[0],
        "animalAnalysis.survey.step4.options.activity",
        dict
      );

      const savedDiet = findMatchingOption(
        dietOptions,
        parsed.diet?.[0],
        "animalAnalysis.survey.step4.options.diet",
        dict,
        "yes"
      );

      setFormData({
        lifestyle: savedLifestyle?.id || "",
        lifestyleOther: !savedLifestyle || savedLifestyle.id === "other" ? parsed.lifestyle[0].fr : "",
        activity: savedActivity?.id || "",
        activityOther: !savedActivity || savedActivity.id === "other" ? parsed.activity[0].fr : "",
        diet: savedDiet?.id || "",
        dietDetails: !savedDiet || savedDiet.id === "yes" ? parsed.diet[0].fr : "",
      });
    }
  }, [router, locale, dict]);

  useEffect(() => {
    const isValid =
      formData.lifestyle !== "" &&
      (formData.lifestyle !== "other" ||
        (formData.lifestyle === "other" &&
          formData.lifestyleOther.trim() !== "")) &&
      formData.activity !== "" &&
      (formData.activity !== "other" ||
        (formData.activity === "other" && formData.activityOther.trim() !== "")) &&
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
      const survey_id = localStorage.getItem("animalAnalysis_survey_id");
      if (!survey_id) {
        throw new Error("Missing survey ID");
      }

      // Transform the data to match the template format
      const formattedData = {
        lifestyle: [{
          en: formData.lifestyle === "other"
            ? formData.lifestyleOther
            : dict?.animalAnalysis.survey.step4.options.lifestyle[formData.lifestyle as keyof typeof dict.animalAnalysis.survey.step4.options.lifestyle] || "",
          fr: formData.lifestyle === "other"
            ? formData.lifestyleOther
            : dict?.animalAnalysis.survey.step4.options.lifestyle[formData.lifestyle as keyof typeof dict.animalAnalysis.survey.step4.options.lifestyle] || ""
        }],
        activity: [{
          en: formData.activity === "other"
            ? formData.activityOther
            : dict?.animalAnalysis.survey.step4.options.activity[formData.activity as keyof typeof dict.animalAnalysis.survey.step4.options.activity] || "",
          fr: formData.activity === "other"
            ? formData.activityOther
            : dict?.animalAnalysis.survey.step4.options.activity[formData.activity as keyof typeof dict.animalAnalysis.survey.step4.options.activity] || ""
        }],
        diet: [{
          en: formData.diet === "yes"
            ? formData.dietDetails
            : dict?.animalAnalysis.survey.step4.options.diet[formData.diet as keyof typeof dict.animalAnalysis.survey.step4.options.diet] || "",
          fr: formData.diet === "yes"
            ? formData.dietDetails
            : dict?.animalAnalysis.survey.step4.options.diet[formData.diet as keyof typeof dict.animalAnalysis.survey.step4.options.diet] || ""
        }]
      };

      // Store in LocalStorage
      localStorage.setItem("animalAnalysis_step4", JSON.stringify(formattedData));

      // Send data to the API
      const response = await fetch("/api/animal-survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 4,
          data: {
            lifestyle: formData.lifestyle === "other"
              ? formData.lifestyleOther
              : dict?.animalAnalysis.survey.step4.options.lifestyle[formData.lifestyle as keyof typeof dict.animalAnalysis.survey.step4.options.lifestyle] || "",
            activity: formData.activity === "other"
              ? formData.activityOther
              : dict?.animalAnalysis.survey.step4.options.activity[formData.activity as keyof typeof dict.animalAnalysis.survey.step4.options.activity] || "",
            diet: formData.diet === "yes"
              ? formData.dietDetails
              : dict?.animalAnalysis.survey.step4.options.diet[formData.diet as keyof typeof dict.animalAnalysis.survey.step4.options.diet] || "",
            status: "IN_PROGRESS"
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      // Navigate to next step
      router.push(`/${locale}/animal-analysis/survey/step5`);
    } catch (error) {
      console.error("Error in step 4:", error);
      toast.error(dict?.animalAnalysis.survey.errors.updateFailed);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <AnimalStepsIndicator dict={dict} />
      <Card className="bg-card-survey border-border-card-survey border-4">
        <CardContent className="mt-4">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Lifestyle Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.animalAnalysis.survey.step4.lifestyle} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                value={formData.lifestyle}
                required
                disabled={isLoading}
                name="lifestyle"
                dict={dict}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    lifestyle: value,
                    // Reset lifestyleOther when switching away from "other"
                    lifestyleOther: value === "other" ? prev.lifestyleOther : "",
                  }))
                }
              >
                {lifestyleOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`lifestyle-${option.id}`}
                    />
                    <Label htmlFor={`lifestyle-${option.id}`}>
                      {dict?.animalAnalysis.survey.step4.options.lifestyle[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.lifestyle === "other" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.animalAnalysis.survey.step4.lifestyleDescription}
                    value={formData.lifestyleOther}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        lifestyleOther: e.target.value,
                      }))
                    }
                    required
                    dict={dict}
                  />
                </div>
              )}
            </div>

            {/* Activity Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.animalAnalysis.survey.step4.activity} <span className="text-red-500">*</span>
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
                      {dict?.animalAnalysis.survey.step4.options.activity[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.activity === "other" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.animalAnalysis.survey.step4.activityPlaceholder}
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
                {dict?.animalAnalysis.survey.step4.diet} <span className="text-red-500">*</span>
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
                      {dict?.animalAnalysis.survey.step4.options.diet[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.diet === "yes" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.animalAnalysis.survey.step4.dietPlaceholder}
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
                onClick={() => router.push(`/${locale}/animal-analysis/survey/step3`)}
              >
                {dict?.animalAnalysis.survey.step4.back}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.animalAnalysis.survey.step4.loading : dict?.animalAnalysis.survey.step4.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
};
