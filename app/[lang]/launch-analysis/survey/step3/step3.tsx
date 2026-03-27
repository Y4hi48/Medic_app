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
import { useLanguage } from "@/lib/lang/language-provider";
import { Dictionary } from "@/types/dictionary";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { findMatchingOption } from "@/lib/utils/survey-helpers";

type SmokingOption = {
  id: 'none' | 'occasional' | 'moderate' | 'heavy' | 'other';
  key: 'none' | 'occasional' | 'moderate' | 'heavy' | 'other';
};

type AlcoholOption = {
  id: 'none' | 'occasional' | 'moderate' | 'heavy' | 'other';
  key: 'none' | 'occasional' | 'moderate' | 'heavy' | 'other';
};

const smokingOptions: SmokingOption[] = [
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
    id: "heavy",
    key: "heavy"
  },
  {
    id: "other",
    key: "other"
  },
];

const alcoholOptions: AlcoholOption[] = [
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
    id: "heavy",
    key: "heavy"
  },
  {
    id: "other",
    key: "other"
  },
];

export default function Step3({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [formData, setFormData] = useState({
    smoking: "",
    smokingOther: "",
    alcohol: "",
    alcoholOther: "",
  });
  const [isFormValid, setIsFormValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => {
    // Check payment status
    const survey_id = localStorage.getItem("survey_id");
    const paymentStatus = localStorage.getItem("paymentStatus");
    if (!survey_id) {
      toast.error(dict?.launchAnalysis.survey.errors.missingSurveyId);
      router.push(`/${locale}/launch-analysis`);
      return;
    }
    if (paymentStatus !== "PAID") {
      toast.error(dict?.launchAnalysis.survey.errors.missingPayment);
      router.push(`/${locale}/launch-analysis/payment`);
      return;
    }

    // Load saved data if exists
    const savedData = localStorage.getItem("step3");
    if (savedData) {
      const parsed = JSON.parse(savedData);

      const savedSmoking = findMatchingOption(
        smokingOptions,
        parsed.fume?.[0],
        "launchAnalysis.survey.step3.options.smoking",
        dict
      );

      const savedAlcohol = findMatchingOption(
        alcoholOptions,
        parsed.alcool?.[0],
        "launchAnalysis.survey.step3.options.alcohol",
        dict
      );

      setFormData({
        smoking: savedSmoking?.id || "",
        smokingOther: !savedSmoking || savedSmoking.id === "other" ? parsed.fume[0].fr : "",
        alcohol: savedAlcohol?.id || "",
        alcoholOther: !savedAlcohol || savedAlcohol.id === "other" ? parsed.alcool[0].fr : "",
      });
    }
  }, [router, locale, dict]);

  useEffect(() => {
    const isValid =
      formData.smoking !== "" &&
      (formData.smoking !== "other" ||
        (formData.smoking === "other" &&
          formData.smokingOther?.trim() !== "")) &&
      formData.alcohol !== "" &&
      (formData.alcohol !== "other" ||
        (formData.alcohol === "other" && formData.alcoholOther?.trim() !== ""));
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
        fume: [{
          en: formData.smoking === "other"
            ? formData.smokingOther
            : dict?.launchAnalysis.survey.step3.options.smoking[formData.smoking as keyof typeof dict.launchAnalysis.survey.step3.options.smoking] || "",
          fr: formData.smoking === "other"
            ? formData.smokingOther
            : dict?.launchAnalysis.survey.step3.options.smoking[formData.smoking as keyof typeof dict.launchAnalysis.survey.step3.options.smoking] || ""
        }],
        alcool: [{
          en: formData.alcohol === "other"
            ? formData.alcoholOther
            : dict?.launchAnalysis.survey.step3.options.alcohol[formData.alcohol as keyof typeof dict.launchAnalysis.survey.step3.options.alcohol] || "",
          fr: formData.alcohol === "other"
            ? formData.alcoholOther
            : dict?.launchAnalysis.survey.step3.options.alcohol[formData.alcohol as keyof typeof dict.launchAnalysis.survey.step3.options.alcohol] || ""
        }]
      };

      // Store in LocalStorage for later use
      localStorage.setItem("step3", JSON.stringify(formattedData));

      // Send only the string values to the API
      const response = await fetch("/api/survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 3,
          data: {
            fume: formData.smoking === "other"
              ? formData.smokingOther
              : dict?.launchAnalysis.survey.step3.options.smoking[formData.smoking as keyof typeof dict.launchAnalysis.survey.step3.options.smoking] || "",
            alcool: formData.alcohol === "other"
              ? formData.alcoholOther
              : dict?.launchAnalysis.survey.step3.options.alcohol[formData.alcohol as keyof typeof dict.launchAnalysis.survey.step3.options.alcohol] || "",
            status: "IN_PROGRESS"
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      router.push(`/${locale}/launch-analysis/survey/step4`);
    } catch (error) {
      console.error("Error updating survey:", error);
      toast.error(dict?.launchAnalysis.survey.errors.updateFailed);
      setIsLoading(false);
    }
  };

  return (
    <>
      <StepsIndicator dict={dict} />
      <Card className="bg-card-survey border-border-card-survey border-4">
        <CardContent className="mt-4">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Smoking Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.launchAnalysis.survey.step3.smoking} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                required
                value={formData.smoking}
                disabled={isLoading}
                name="smoking"
                dict={dict}
                onValueChange={(value) => {
                  setFormData((prev) => ({
                    ...prev,
                    smoking: value,
                    // Reset smokingOther when switching away from "other"
                    smokingOther: value === "other" ? prev.smokingOther : "",
                  }));
                }}
              >
                {smokingOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`smoking-${option.id}`}
                    />
                    <Label htmlFor={`smoking-${option.id}`}>
                      {dict?.launchAnalysis.survey.step3.options.smoking[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.smoking === "other" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.launchAnalysis.survey.step3.smokingPlaceholder}
                    value={formData.smokingOther || ""}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        smokingOther: e.target.value,
                      }))
                    }
                    required
                    dict={dict}
                  />
                </div>
              )}
            </div>

            {/* Alcohol Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.launchAnalysis.survey.step3.alcohol} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                value={formData.alcohol}
                disabled={isLoading}
                required
                name="alcohol"
                dict={dict}
                onValueChange={(value) => {
                  setFormData((prev) => ({
                    ...prev,
                    alcohol: value,
                    // Reset alcoholOther when switching away from "other"
                    alcoholOther: value === "other" ? prev.alcoholOther : "",
                  }));
                }}
              >
                {alcoholOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`alcohol-${option.id}`}
                    />
                    <Label htmlFor={`alcohol-${option.id}`}>
                      {dict?.launchAnalysis.survey.step3.options.alcohol[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.alcohol === "other" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.launchAnalysis.survey.step3.alcoholPlaceholder}
                    value={formData.alcoholOther || ""}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        alcoholOther: e.target.value,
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
                onClick={() => router.push(`/${locale}/launch-analysis/survey/step2`)}
              >
                {dict?.launchAnalysis.survey.step3.back}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.launchAnalysis.survey.step3.loading : dict?.launchAnalysis.survey.step3.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
};
