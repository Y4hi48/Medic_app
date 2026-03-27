"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StepsIndicator } from "@/components/utils/steps-indicator";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Dictionary } from "@/types/dictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ChevronDownIcon } from "lucide-react";
import { useServerConfig } from "@/lib/server-config-provider";

interface Step2Props {
  dict: Dictionary;
  lang: ValidLocale;
}

export default function Step2({ dict, lang }: Step2Props) {
  const { serverConfig } = useServerConfig();
  const [isAgeValid, setIsAgeValid] = useState(false);
  const [isHeightValid, setIsHeightValid] = useState(false);
  const [isWeightValid, setIsWeightValid] = useState(false);

  const router = useRouter();

  // Determine initial units based on environment variables
  const initialUnitTaille =
    serverConfig === "US"
      ? "feet"
      : "cm";
  const initialUnitPoids =
    serverConfig === "US"
      ? "lbs"
      : "kg";

  const [formData, setFormData] = useState({
    age: "",
    taille: "",
    poids: "",
    unit_taille: initialUnitTaille,
    unit_poids: initialUnitPoids,
    inch: ""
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
    const savedData = localStorage.getItem("step2");
    if (savedData) {
      const parsed = JSON.parse(savedData);
      // parsed.taille if parsed.unit_taille is feet, split it into two numbers
      if (parsed.unit_taille === "feet") {
        const [feet, inch] = parsed.taille.toString().split(".");
        parsed.taille = feet;
        parsed.inch = inch;
      }
      setFormData({
        age: parsed.age?.toString() || "",
        taille: parsed.taille || "",
        inch: parsed.inch || "",
        poids: parsed.poids?.toString() || "",
        unit_poids: parsed.unit_poids || "kg",
        unit_taille: parsed.unit_taille || "cm",
      });
    }
  }, [router, lang, dict]);

  useEffect(() => {
    const age = Number(formData.age);
    const height = Number(formData.taille);
    const weight = Number(formData.poids);

    const isAgeValid = age >= 0 && age <= 120;
    const isHeightValid = height >= 1 && height <= 280;
    const isWeightValid = weight >= 1 && weight <= 650;

    setIsAgeValid(isAgeValid);
    setIsHeightValid(isHeightValid);
    setIsWeightValid(isWeightValid);

    const isValid = isAgeValid && isHeightValid && isWeightValid &&
      formData.age !== "" &&
      formData.taille !== "" &&
      formData.poids !== "";

    setIsFormValid(isValid);
  }, [formData, dict]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid) {
      toast.error(dict?.launchAnalysis.survey.errors.validation);
      return;
    }
    setIsLoading(true);

    try {
      const survey_id = localStorage.getItem("survey_id");
      if (!survey_id) {
        throw new Error("Missing survey ID");
      }

      // Calculer la taille en fonction de l'unité
      const tailleEnCm =
        formData.unit_taille === "cm"
          ? Number(formData.taille)
          : Number(formData.taille + "." + formData.inch);

      // Transform the data to match the template format
      const formattedData = {
        age: Number(formData.age),
        taille: tailleEnCm,
        poids: Number(formData.poids),
        unit_poids: formData.unit_poids,
        unit_taille: formData.unit_taille
      };

      // Store in LocalStorage
      localStorage.setItem("step2", JSON.stringify(formattedData));

      // Update survey in database
      const response = await fetch("/api/survey/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          survey_id,
          step: 2,
          data: formattedData,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update survey");
      }

      // Navigate to next step
      router.push(`/${lang}/analysis/launch-analysis/survey/step3`);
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
            <div className="flex flex-col gap-4">
              <div className="space-y-2">
                <Label htmlFor="age">
                  {dict?.launchAnalysis.survey.step2.age} <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="age"
                  name="age"
                  type="number"
                  min="0"
                  max="120"
                  required
                  dict={dict}
                  placeholder={dict?.launchAnalysis.survey.step2.agePlaceholder}
                  value={formData.age}
                  onChange={(e) => setFormData((prev) => ({ ...prev, age: e.target.value }))}
                />
                {formData.age && !isAgeValid && (
                  <p className="text-red-500 text-sm">{dict?.launchAnalysis.survey.step2.errors.age}</p>
                )}
              </div>

              <div className="space-y-2">
                {/* Libellé sur une ligne */}
                <Label htmlFor="taille">
                  {dict?.launchAnalysis.survey.step2.height} <span className="text-red-500">*</span>
                </Label>

                {/* Conteneur pour les champs Input et le sélecteur */}
                <div className="flex items-center gap-4">
                  {formData.unit_taille === "feet" ? (
                    <>
                      {/* Champ pour Feet */}
                      <Input
                        id="feet"
                        name="feet"
                        type="number"
                        step="1"
                        min="1"
                        max="9"
                        placeholder="Ft"
                        value={formData.taille || ""}
                        onChange={(e) => setFormData((prev) => ({ ...prev, taille: e.target.value }))}
                        className="flex-1"
                      />

                      {/* Champ pour Inches */}
                      <Input
                        id="inches"
                        name="inches"
                        type="number"
                        step="1"
                        min="0"
                        max="11"
                        placeholder="In"
                        value={formData.inch || ""}
                        onChange={(e) => setFormData((prev) => ({ ...prev, inch: e.target.value }))}
                        className="flex-1"
                      />
                    </>
                  ) : (
                    <Input
                      id="taille"
                      name="taille"
                      type="number"
                      step="0.1"
                      min="1"
                      max="280"
                      placeholder={dict?.launchAnalysis.survey.step2.heightPlaceholder}
                      value={formData.taille}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, taille: e.target.value }))
                      }
                      className="flex-1"
                    />
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center justify-between gap-2 border rounded-lg px-2 py-1 cursor-pointer">
                      {formData.unit_taille === "cm" ? "cm" : "ft/in"}
                      <ChevronDownIcon className="w-4 h-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => setFormData((prev) => ({ ...prev, unit_taille: "cm" }))}>cm</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setFormData((prev) => ({ ...prev, unit_taille: "feet" }))}>ft/in</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {/* Message d'erreur */}
                {formData.taille && !isHeightValid && (
                  <p className="text-red-500 text-sm">{dict?.launchAnalysis.survey.step2.errors.height}</p>
                )}
              </div>

              <div className="space-y-2">
                {/* Libellé sur une ligne */}
                <Label htmlFor="poids">
                  {dict?.launchAnalysis.survey.step2.weight} <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-center gap-4">
                  <Input
                    id="poids"
                    name="poids"
                    type="number"
                    step="0.1"
                    min={formData.unit_poids === "kg" ? "1" : "0.5"} // Min adapté à l'unité
                    max={formData.unit_poids === "kg" ? "650" : "1400"} // Max adapté à l'unité
                    required
                    dict={dict}
                    placeholder={dict?.launchAnalysis.survey.step2.weightPlaceholder}
                    value={formData.poids}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, poids: e.target.value }))
                    }
                    className="flex-1" // Prend tout l'espace restant
                  />
                  <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center justify-between gap-2 border rounded-lg px-2 py-1 cursor-pointer">
                      {formData.unit_poids}
                      <ChevronDownIcon className="w-4 h-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => setFormData((prev) => ({ ...prev, unit_poids: "kg" }))}>kg</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setFormData((prev) => ({ ...prev, unit_poids: "lbs" }))}>lbs</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Message d'erreur */}
                {formData.poids && !isWeightValid && (
                  <p className="text-red-500 text-sm">{dict?.launchAnalysis.survey.step2.errors.weight}</p>
                )}
              </div>
            </div>

            <div className="flex justify-between">
              <Button
                variant="outline"
                type="button"
                onClick={() => router.push(`/${lang}/analysis/launch-analysis/survey/step1`)}
                disabled={isLoading}
              >
                {dict?.launchAnalysis.survey.step2.back}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? dict?.launchAnalysis.survey.step2.loading : dict?.launchAnalysis.survey.step2.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
