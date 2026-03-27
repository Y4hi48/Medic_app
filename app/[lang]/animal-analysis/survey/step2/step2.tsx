"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { AnimalStepsIndicator } from "@/components/utils/animal-steps-indicator";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useLanguage } from "@/lib/lang/language-provider";
import { Dictionary } from "@/types/dictionary";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { findMatchingOption } from "@/lib/utils/survey-helpers";

type ReasonOption = {
  id: 'routine' | 'symptoms' | 'disease' | 'treatment' | 'emergency' | 'other';
  key: 'routine' | 'symptoms' | 'disease' | 'treatment' | 'emergency' | 'other';
};

type SexOption = {
  id: 'nonSpayedFemale' | 'spayedFemale' | 'nonNeuteredMale' | 'neuteredMale' | 'other';
  key: 'nonSpayedFemale' | 'spayedFemale' | 'nonNeuteredMale' | 'neuteredMale' | 'other';
};

type FormData = {
  reason: ReasonOption['id'] | '';
  reasonOther: string;
  sex: SexOption['id'] | '';
  sexOther: string;
};

const reasonOptions: ReasonOption[] = [
  {
    id: "routine",
    key: "routine"
  },
  {
    id: "symptoms",
    key: "symptoms"
  },
  {
    id: "disease",
    key: "disease"
  },
  {
    id: "treatment",
    key: "treatment"
  },
  {
    id: "emergency",
    key: "emergency"
  },
  {
    id: "other",
    key: "other"
  },
];

const sexOptions: SexOption[] = [
  {
    id: "nonSpayedFemale",
    key: "nonSpayedFemale"
  },
  {
    id: "spayedFemale",
    key: "spayedFemale"
  },
  {
    id: "nonNeuteredMale",
    key: "nonNeuteredMale"
  },
  {
    id: "neuteredMale",
    key: "neuteredMale"
  },
  {
    id: "other",
    key: "other"
  }
];

export default function Step2({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [formData, setFormData] = useState<FormData>({
    reason: "",
    reasonOther: "",
    sex: "",
    sexOther: "",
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
    const savedData = localStorage.getItem("animalAnalysis_step2");
    if (savedData) {
      const parsed = JSON.parse(savedData);

      const savedReason = findMatchingOption(
        reasonOptions,
        parsed.reason?.[0],
        "animalAnalysis.survey.step2.options.reasons",
        dict,
        "other"
      );

      const savedSex = findMatchingOption(
        sexOptions,
        parsed.sex?.[0],
        "animalAnalysis.survey.step2.options.sex",
        dict,
        "other"
      );

      setFormData({
        reason: savedReason?.id || "",
        reasonOther: !savedReason || savedReason.id === "other" ? parsed.reason[0].fr : "",
        sex: savedSex?.id || "",
        sexOther: !savedSex || savedSex.id === "other" ? parsed.sex[0].fr : "",
      });
    }
  }, [router, locale, dict]);

  useEffect(() => {
    const isValid =
      formData.reason !== "" &&
      (formData.reason !== "other" ||
        (formData.reason === "other" &&
          formData.reasonOther?.trim() !== "")) &&
      formData.sex !== "" &&
      (formData.sex !== "other" ||
        (formData.sex === "other" && formData.sexOther?.trim() !== ""));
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

      // Format the data
      const formattedData = {
        reason: [{
          en: formData.reason === "other"
            ? formData.reasonOther
            : dict?.animalAnalysis.survey.step2.options.reasons[formData.reason as keyof typeof dict.animalAnalysis.survey.step2.options.reasons] || "",
          fr: formData.reason === "other"
            ? formData.reasonOther
            : dict?.animalAnalysis.survey.step2.options.reasons[formData.reason as keyof typeof dict.animalAnalysis.survey.step2.options.reasons] || ""
        }],
        sex: [{
          en: formData.sex === "other"
            ? formData.sexOther
            : dict?.animalAnalysis.survey.step2.options.sex[formData.sex as keyof typeof dict.animalAnalysis.survey.step2.options.sex] || "",
          fr: formData.sex === "other"
            ? formData.sexOther
            : dict?.animalAnalysis.survey.step2.options.sex[formData.sex as keyof typeof dict.animalAnalysis.survey.step2.options.sex] || ""
        }],
        status: "IN_PROGRESS"
      };

      const response = await fetch("/api/animal-survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 2,
          data: {
            reason: formData.reason === "other"
              ? formData.reasonOther
              : dict?.animalAnalysis.survey.step2.options.reasons[formData.reason as keyof typeof dict.animalAnalysis.survey.step2.options.reasons] || "",
            sex: dict?.animalAnalysis.survey.step2.options.sex[formData.sex as keyof typeof dict.animalAnalysis.survey.step2.options.sex] || "",
            status: "IN_PROGRESS"
          }
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      // Save step2 data in LocalStorage
      localStorage.setItem("animalAnalysis_step2", JSON.stringify(formattedData));

      router.push(`/${locale}/animal-analysis/survey/step3`);
    } catch (error) {
      console.error("Error updating survey:", error);
      toast.error(dict?.animalAnalysis.survey.errors.updateFailed);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const initializeStep = () => {
      // Get personalInfo from URL parameters
      const urlParams = new URLSearchParams(window.location.search);
      const personalInfoStr = urlParams.get('animalAnalysis_personalInfo');
      const survey_id = urlParams.get('animalAnalysis_survey_id');
      const paymentStatus = urlParams.get('animalAnalysis_paymentStatus');

      if (personalInfoStr) {
        try {
          const personalInfo = JSON.parse(decodeURIComponent(personalInfoStr));
          localStorage.setItem('animalAnalysis_personalInfo', JSON.stringify(personalInfo));
        } catch (error) {
          console.error('Error parsing personalInfo from URL:', error);
        }
      }

      if (survey_id) {
        try {
          localStorage.setItem('animalAnalysis_survey_id', survey_id);
        } catch (error) {
          console.error('Error setting survey_id in LocalStorage:', error);
        }
      }

      if (paymentStatus) {
        try {
          localStorage.setItem('animalAnalysis_paymentStatus', paymentStatus);
        } catch (error) {
          console.error('Error setting paymentStatus in LocalStorage:', error);
        }
      }
    };

    initializeStep();
  }, []);

  return (
    <>
      <AnimalStepsIndicator dict={dict} />
      <Card className="bg-card-survey border-border-card-survey border-4">
        <CardContent className="mt-4">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Reason Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.animalAnalysis.survey.step2.reason} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                value={formData.reason}
                disabled={isLoading}
                required
                name="reason"
                dict={dict}
                onValueChange={(value: ReasonOption['id']) => {
                  setFormData((prev) => ({
                    ...prev,
                    reason: value,
                    reasonOther: value === "other" ? prev.reasonOther : "",
                  }));
                }}
              >
                {reasonOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`reason-${option.id}`}
                    />
                    <Label htmlFor={`reason-${option.id}`}>
                      {dict?.animalAnalysis.survey.step2.options.reasons[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.reason === "other" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.animalAnalysis.survey.step2.reasonOtherPlaceholder}
                    value={formData.reasonOther || ""}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        reasonOther: e.target.value,
                      }))
                    }
                    required
                    dict={dict}
                  />
                </div>
              )}
            </div>

            {/* Sex Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.animalAnalysis.survey.step2.sex} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                value={formData.sex}
                disabled={isLoading}
                required
                name="sex"
                dict={dict}
                onValueChange={(value: SexOption['id']) =>
                  setFormData((prev) => ({ ...prev, sex: value }))
                }
              >
                {sexOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`gender-${option.id}`}
                    />
                    <Label htmlFor={`gender-${option.id}`}>
                      {dict?.animalAnalysis.survey.step2.options.sex[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.sex === "other" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.animalAnalysis.survey.step2.sexOtherPlaceholder}
                    value={formData.sexOther || ""}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        sexOther: e.target.value,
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
                onClick={() => router.push(`/${locale}/animal-analysis/survey/step1`)}
                disabled={isLoading}
              >
                {dict?.animalAnalysis.survey.step2.back}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.animalAnalysis.survey.step2.loading : dict?.animalAnalysis.survey.step2.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
};
