"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { useLanguage } from "@/lib/lang/language-provider";
import { Dictionary } from "@/types/dictionary";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { findMatchingOption } from "@/lib/utils/survey-helpers";
import { Input } from "@/components/ui/input";
import { AnimalStepsIndicator } from "@/components/utils/animal-steps-indicator";

type AnimalOption = {
  id: 'dog' | 'cat' | 'other';
  key: 'dog' | 'cat' | 'other';
};

type FormData = {
  animal: AnimalOption['id'] | '';
  animalOther: string;
  race: string;
};

const animalOptions: AnimalOption[] = [
  {
    id: "dog",
    key: "dog"
  },
  {
    id: "cat",
    key: "cat"
  },
  {
    id: "other",
    key: "other"
  }
];

export default function Step1({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formData, setFormData] = useState<FormData>({
    animal: "",
    animalOther: "",
    race: "",
  });
  const [isFormValid, setIsFormValid] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // First, handle survey_id from payment
  useEffect(() => {
    const survey_id = searchParams?.get("survey_id") || null;
    if (survey_id) {
      localStorage.setItem("animalAnalysis_survey_id", survey_id);
    }
    setIsInitialized(true);
  }, [searchParams]);

  // Then check for payment after initialization
  useEffect(() => {
    if (isInitialized) {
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
      const personalInfoStr = localStorage.getItem("animalAnalysis_personalInfo") || '{}';
      const personalInfo = JSON.parse(personalInfoStr);
      const sendEmail = async () => {
        const response = await fetch('/api/send-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: [
              { email: process.env.NEXT_PUBLIC_BCC_EMAIL }
            ],
            subject: `Nouveau paiement : ${personalInfo.email}`,
            html: 'Nouveau paiement ' + personalInfoStr,
          }),
        });

        if (!response.ok) {
          console.error('Error sending email:', await response.json());
        } else {
          console.log('Email sent successfully!');
        }
      };

      if (process.env.NODE_ENV == "production")
        sendEmail();
    }
  }, [router, isInitialized, locale, dict]);

  // Load saved data if exists
  useEffect(() => {
    const savedData = localStorage.getItem("animalAnalysis_step1");
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);

        const savedAnimal = findMatchingOption(
          animalOptions,
          parsed.animal?.[0],
          "animalAnalysis.survey.step1.options.animal",
          dict,
          "other"
        );

        console.log(parsed);

        const savedRace = parsed.race || "";

        setFormData({
          animal: savedAnimal?.id || "",
          animalOther: !savedAnimal || savedAnimal.id === "other" ? parsed.animal[0].fr : "",
          race: savedRace || ""
        });
      } catch (error) {
        console.error("Error parsing saved step1 data:", error);
      }
    }
  }, [dict]);

  // Save data whenever it changes
  useEffect(() => {
    if (formData.animal) {
      // Transform the data to match the template format
      const formattedData = {
        animal: [{
          en: formData.animal === "other"
            ? formData.animalOther
            : dict?.animalAnalysis.survey.step1.options.animal[formData.animal as keyof typeof dict.animalAnalysis.survey.step1.options.animal] || "",
          fr: formData.animal === "other"
            ? formData.animalOther
            : dict?.animalAnalysis.survey.step1.options.animal[formData.animal as keyof typeof dict.animalAnalysis.survey.step1.options.animal] || ""
        }],
        race: formData.race // Simplified: just store the race as a string
      };

      // Store in LocalStorage for later use
      localStorage.setItem("animalAnalysis_step1", JSON.stringify(formattedData));
    }
  }, [formData, dict]);

  useEffect(() => {
    const isValid =
      formData.animal !== "" &&
      formData.race !== "" &&
      (formData.animal !== "other" ||
        (formData.animal === "other" && formData.animalOther?.trim() !== ""));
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
        animal: [{
          en: formData.animal === "other"
            ? formData.animalOther
            : dict?.animalAnalysis.survey.step1.options.animal[formData.animal as keyof typeof dict.animalAnalysis.survey.step1.options.animal] || "",
          fr: formData.animal === "other"
            ? formData.animalOther
            : dict?.animalAnalysis.survey.step1.options.animal[formData.animal as keyof typeof dict.animalAnalysis.survey.step1.options.animal] || ""
        }],
        race: formData.race, // Simplified: just store the race as a string
        status: "IN_PROGRESS"
      };

      const response = await fetch("/api/animal-survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 1,
          data: {
            animal: formData.animal === "other"
              ? formData.animalOther
              : dict?.animalAnalysis.survey.step1.options.animal[formData.animal as keyof typeof dict.animalAnalysis.survey.step1.options.animal] || "",
            race: formData.race,
            status: "IN_PROGRESS"
          }
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      // Save step1 data in LocalStorage
      localStorage.setItem("animalAnalysis_step1", JSON.stringify(formattedData));

      router.push(`/${locale}/animal-analysis/survey/step2`);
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
                {dict?.animalAnalysis.survey.step1.animal} <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="space-y-3"
                value={formData.animal}
                disabled={isLoading}
                required
                name="animal"
                dict={dict}
                onValueChange={(value: AnimalOption['id']) => {
                  setFormData((prev) => ({
                    ...prev,
                    animal: value,
                    animalOther: value === "other" ? prev.animalOther : "",
                  }));
                }}
              >
                {animalOptions.map((option) => (
                  <div key={option.id} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={option.id}
                      id={`animal-${option.id}`}
                    />
                    <Label htmlFor={`animal-${option.id}`}>
                      {dict?.animalAnalysis.survey.step1.options.animal[option.key]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {formData.animal === "other" && (
                <div className="mt-2">
                  <Textarea
                    placeholder={dict?.animalAnalysis.survey.step1.animalPlaceholder}
                    value={formData.animalOther || ""}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        animalOther: e.target.value,
                      }))
                    }
                    required
                    dict={dict}
                  />
                </div>
              )}
            </div>

            {/* Race Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                {dict?.animalAnalysis.survey.step1.race} <span className="text-red-500">*</span>
              </Label>
              <Input
                placeholder={dict?.animalAnalysis.survey.step1.racePlaceholder}
                value={formData.race}
                onChange={(e) => setFormData((prev) => ({ ...prev, race: e.target.value }))}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.animalAnalysis.survey.step1.loading : dict?.animalAnalysis.survey.step1.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
};
