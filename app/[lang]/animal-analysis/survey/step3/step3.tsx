"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/lang/language-provider";
import { Dictionary } from "@/types/dictionary";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ChevronDownIcon } from "lucide-react";
import { AnimalStepsIndicator } from "@/components/utils/animal-steps-indicator";
import { useServerConfig } from "@/lib/server-config-provider";

export default function Step3({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const { serverConfig } = useServerConfig();
  const [isAgeValid, setIsAgeValid] = useState(false);
  const [isWeightValid, setIsWeightValid] = useState(false);

  const router = useRouter();

  const initialUnitWeight = serverConfig === 'US' ? 'lbs' : 'kg';

  const [formData, setFormData] = useState({
    age: "",
    weight: "",
    unit_weight: initialUnitWeight,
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
    const savedData = localStorage.getItem("animalAnalysis_step3");
    if (savedData) {
      const parsed = JSON.parse(savedData);
      setFormData({
        age: parsed.age?.toString() || "",
        weight: parsed.weight?.toString() || "",
        unit_weight: parsed.unit_weight || initialUnitWeight,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, locale, dict]);

  useEffect(() => {
    const age = Number(formData.age);
    const weight = Number(formData.weight);

    const isAgeValid = age >= 0 && age <= 120;
    const isWeightValid = weight >= 1 && weight <= 650;

    setIsAgeValid(isAgeValid);
    setIsWeightValid(isWeightValid);

    const isValid = isAgeValid && isWeightValid &&
      formData.age !== "" &&
      formData.weight !== "";

    setIsFormValid(isValid);
  }, [formData, dict]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid) {
      toast.error(dict?.animalAnalysis.survey.errors.validation);
      return;
    }
    setIsLoading(true);

    try {
      const survey_id = localStorage.getItem("animalAnalysis_survey_id");
      if (!survey_id) {
        throw new Error("Missing survey ID");
      }

      // Transform the data to match the template format
      const formattedData = {
        age: Number(formData.age),
        weight: Number(formData.weight),
        unit_weight: formData.unit_weight,
      };

      // Store in LocalStorage
      localStorage.setItem("animalAnalysis_step3", JSON.stringify(formattedData));

      // Update survey in database
      const response = await fetch("/api/animal-survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 3,
          data: formattedData,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      // Navigate to next step
      router.push(`/${locale}/animal-analysis/survey/step4`);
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
            <div className="flex flex-col gap-4">
              <div className="space-y-2">
                <Label htmlFor="age">
                  {dict?.animalAnalysis.survey.step3.age} <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="age"
                  name="age"
                  type="number"
                  min="0"
                  max="120"
                  required
                  dict={dict}
                  placeholder={dict?.animalAnalysis.survey.step3.agePlaceholder}
                  value={formData.age}
                  onChange={(e) => setFormData((prev) => ({ ...prev, age: e.target.value }))}
                />
                {formData.age && !isAgeValid && (
                  <p className="text-red-500 text-sm">{dict?.animalAnalysis.survey.step3.errors.age}</p>
                )}
              </div>

              <div className="space-y-2">
                {/* Libellé sur une ligne */}
                <Label htmlFor="weight">
                  {dict?.animalAnalysis.survey.step3.weight} <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-center gap-4">
                  <Input
                    id="weight"
                    name="weight"
                    type="number"
                    step="0.1"
                    min={formData.unit_weight === "kg" ? "1" : "0.5"} // Min adapté à l'unité
                    max={formData.unit_weight === "kg" ? "650" : "1400"} // Max adapté à l'unité
                    required
                    dict={dict}
                    placeholder={dict?.animalAnalysis.survey.step3.weightPlaceholder}
                    value={formData.weight}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, weight: e.target.value }))
                    }
                    className="flex-1" // Prend tout l'espace restant
                  />
                  <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center justify-between gap-2 border rounded-lg px-2 py-1 cursor-pointer">
                      {formData.unit_weight}
                      <ChevronDownIcon className="w-4 h-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => setFormData((prev) => ({ ...prev, unit_weight: "kg" }))}>kg</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setFormData((prev) => ({ ...prev, unit_weight: "lbs" }))}>lbs</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Message d'erreur */}
                {formData.weight && !isWeightValid && (
                  <p className="text-red-500 text-sm">{dict?.animalAnalysis.survey.step3.errors.weight}</p>
                )}
              </div>
            </div>

            <div className="flex justify-between">
              <Button
                variant="outline"
                type="button"
                onClick={() => router.push(`/${locale}/animal-analysis/survey/step2`)}
                disabled={isLoading}
              >
                {dict?.animalAnalysis.survey.step3.back}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.animalAnalysis.survey.step3.loading : dict?.animalAnalysis.survey.step3.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
