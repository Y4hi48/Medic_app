"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/lang/language-provider";
import { Dictionary } from "@/types/dictionary";

export default function PersonalInfo({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const router = useRouter();

  const [emailError, setEmailError] = useState<string>("");
  const [termsError, setTermsError] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    confirmEmail: "",
    terms: "",
  });

  const [isFormValid, setIsFormValid] = useState(false);

  useEffect(() => {
    const isValid =
      formData.firstname !== "" &&
      formData.lastname !== "" &&
      formData.email !== "" &&
      formData.confirmEmail !== "" &&
      formData.email === formData.confirmEmail &&
      formData.terms === "yes";

    setIsFormValid(isValid);

    // Save form data as draft in LocalStorage whenever it changes
    if (formData.firstname || formData.lastname || formData.email) {
      localStorage.setItem("animalAnalysis_personalInfoDraft", JSON.stringify(formData));
    }
  }, [formData]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "email" || name === "confirmEmail") {
      setEmailError("");
    }
  };

  const handleTermsChange = (value: string) => {
    setFormData((prev) => ({ ...prev, terms: value }));
    setTermsError("");
  };

  const checkOngoingSurvey = async () => {
    try {
      const response = await fetch("/api/animal-survey/check-ongoing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email }),
      });

      const data = await response.json();
      if (data.surveys && data.surveys.length > 0) {
        // Get the most recent paid survey
        const paidSurvey = data.surveys[0]; // They're already sorted by date in the API

        // Store personal info in LocalStorage
        const personalInfo = {
          email: formData.email,
          nameandfirstname: `${formData.lastname} ${formData.firstname}`,
          firstname: formData.firstname,
          lastname: formData.lastname
        };
        localStorage.setItem("animalAnalysis_personalInfo", JSON.stringify(personalInfo));
        localStorage.setItem("animalAnalysis_survey_id", paidSurvey.survey_id);
        localStorage.setItem("animalAnalysis_paymentStatus", "PAID");
        return true;
      }
    } catch (error) {
      console.error("Error checking ongoing surveys:", error);
    }
    return false;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid || isLoading) {
      if (formData.email !== formData.confirmEmail) {
        toast.error(dict?.animalAnalysis.personalInfo.errors.emailMismatch);
        setEmailError(dict?.animalAnalysis.personalInfo.errors.emailMismatch);
        return;
      }
      if (formData.terms !== "yes") {
        toast.error(dict?.animalAnalysis.personalInfo.errors.termsRequired);
        setTermsError(dict?.animalAnalysis.personalInfo.errors.termsRequired);
        return;
      }
      return;
    }

    setIsLoading(true);

    // Check for ongoing paid survey first
    const hasOngoing = await checkOngoingSurvey();
    if (!hasOngoing) {
      // If no ongoing paid survey, proceed with handleStartNewSurvey
      await handleStartNewSurvey();
    } else {
      const personalInfo = localStorage.getItem("animalAnalysis_personalInfo");
      const survey_id = localStorage.getItem("animalAnalysis_survey_id");
      const paymentStatus = localStorage.getItem("animalAnalysis_paymentStatus");

      const redirectUrl = `${process.env.NEXT_PUBLIC_HOST}/${locale}/animal-analysis/survey/step1?` +
        `personalInfo=${encodeURIComponent(JSON.stringify(personalInfo))}&survey_id=${survey_id}&paymentStatus=${paymentStatus}`;
      if (window.top && window.top !== window.self) {
        window.top.location.href = redirectUrl;
      } else {
        window.location.href = redirectUrl;
      }
    }
    setIsLoading(false);
  };

  const handleBack = () => {
    // Save current form state before navigating back
    if (formData.firstname || formData.lastname || formData.email) {
      localStorage.setItem("animalAnalysis_personalInfoDraft", JSON.stringify(formData));
    }
    // Don't clear PDF data and survey_id when going back
    const pdfData = localStorage.getItem("animalAnalysis_pdfFileData");
    const pdfFileName = localStorage.getItem("animalAnalysis_pdfFileName");
    const pdfFileSize = localStorage.getItem("animalAnalysis_pdfFileSize");
    const pdfPassword = localStorage.getItem("animalAnalysis_pdfPassword");
    const surveyId = localStorage.getItem("animalAnalysis_survey_id");

    // Clear other data except PDF-related data and survey_id
    Object.keys(localStorage).forEach(localStorageName => {
      if (!['animalAnalysis_pdfFileName', 'animalAnalysis_pdfFileSize', 'animalAnalysis_pdfPassword', 'animalAnalysis_personalInfoDraft', 'animalAnalysis_survey_id'].includes(localStorageName)) {
        localStorage.removeItem(localStorageName);
      }
    });

    // Restore PDF data and survey_id
    if (pdfData) localStorage.setItem("animalAnalysis_pdfFileData", pdfData);
    if (pdfFileName) localStorage.setItem("animalAnalysis_pdfFileName", pdfFileName);
    if (pdfFileSize) localStorage.setItem("animalAnalysis_pdfFileSize", pdfFileSize);
    if (pdfPassword) localStorage.setItem("animalAnalysis_pdfPassword", pdfPassword);
    if (surveyId) localStorage.setItem("animalAnalysis_survey_id", surveyId);

    router.push(`/${locale}/animal-analysis`);
  };

  const handleStartNewSurvey = async () => {
    setIsLoading(true);

    try {
      // Get the PDF data from localStorage
      const pdfData = localStorage.getItem("animalAnalysis_pdfFileData");
      const pdfFileSize = localStorage.getItem("animalAnalysis_pdfFileSize");

      console.log("PDF Data:", pdfData);
      console.log("PDF File Size:", pdfFileSize);
      if (!pdfData || !pdfFileSize) {
        toast.error(dict?.animalAnalysis.personalInfo.errors.missingPdf);
        setIsLoading(false);
        return;
      }

      // Create the survey first to get the survey_id
      const createResponse = await fetch("/api/animal-survey/initial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          nameandfirstname: `${formData.lastname} ${formData.firstname}`,
          firstname: formData.firstname,
          lastname: formData.lastname,
          pdfFileName: `${formData.email}.pdf`,
          pdfFileData: pdfData,
          pdfPassword: localStorage.getItem("animalAnalysis_pdfPassword") || "",
          locale
        }),
      });

      if (!createResponse.ok) {
        throw new Error("Failed to create survey");
      }

      const { surveyId } = await createResponse.json();

      // Store personal info in LocalStorage
      const personalInfo = {
        email: formData.email,
        nameandfirstname: `${formData.lastname} ${formData.firstname}`,
        firstname: formData.firstname,
        lastname: formData.lastname
      };
      localStorage.setItem("animalAnalysis_personalInfo", JSON.stringify(personalInfo));
      localStorage.setItem("animalAnalysis_survey_id", surveyId);

      // Now upload the PDF with the survey_id as filename
      const uploadFormData = new FormData();
      const byteCharacters = atob(pdfData.split(',')[1] || pdfData);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });
      uploadFormData.append("file", blob, `${surveyId}.pdf`);

      const uploadResponse = await fetch("/api/pdf/uploadAnimalSingleFile", {
        method: "POST",
        body: uploadFormData,
      });

      // Wait for the response to be fully read before navigation
      await uploadResponse.text();

      router.push(`/${locale}/animal-analysis/payment`);
    } catch (error) {
      console.error("Error creating survey:", error);
      toast.error(dict?.animalAnalysis.personalInfo.errors.createSurvey);
      setIsLoading(false);
    }
  };

  return (
    <Card className="bg-card-survey border-border-card-survey border-4">
      <CardContent className="mt-4">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="flex flex-col gap-4 md:grid md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstname">
                  {dict?.animalAnalysis.personalInfo.firstname} <span className="text-red-500">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  {dict?.animalAnalysis.personalInfo.firstnameDescription}
                </p>
                <Input
                  id="firstname"
                  name="firstname"
                  required
                  value={formData.firstname}
                  onChange={handleInputChange}
                  disabled={isLoading}
                  dict={dict}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastname">
                  {dict?.animalAnalysis.personalInfo.lastname} <span className="text-red-500">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  {dict?.animalAnalysis.personalInfo.lastnameDescription}
                </p>
                <Input
                  id="lastname"
                  name="lastname"
                  required
                  value={formData.lastname}
                  onChange={handleInputChange}
                  disabled={isLoading}
                  dict={dict}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">
                  {dict?.animalAnalysis.personalInfo.email} <span className="text-red-500">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  {dict?.animalAnalysis.personalInfo.emailDescription}
                </p>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={isLoading}
                  className={emailError ? "border-red-500 focus-visible:ring-red-500" : ""}
                  dict={dict}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmEmail">
                  {dict?.animalAnalysis.personalInfo.confirmEmail} <span className="text-red-500">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  {dict?.animalAnalysis.personalInfo.emailDescription}
                </p>
                <Input
                  id="confirmEmail"
                  name="confirmEmail"
                  type="email"
                  required
                  value={formData.confirmEmail}
                  onChange={handleInputChange}
                  disabled={isLoading}
                  className={emailError ? "border-red-500 focus-visible:ring-red-500" : ""}
                  dict={dict}
                />
                {emailError && (
                  <p className="text-sm text-destructive mt-1">{emailError}</p>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-4">
              <Label className="text-base">
                {dict?.animalAnalysis.personalInfo.confirm1}
                <Link
                  href={dict?.animalAnalysis.personalInfo.urlTerms}
                  target="_blank"
                  className="text-primary underline"
                >
                  {dict?.animalAnalysis.personalInfo.terms}
                </Link>{" "}
                {dict?.animalAnalysis.personalInfo.confirm2}
                <Link
                  href={dict?.animalAnalysis.personalInfo.urlPrivacy}
                  target="_blank"
                  className="text-primary underline"
                >
                  {dict?.animalAnalysis.personalInfo.privacy}
                </Link>{" "}
                <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                className="flex gap-2"
                name="terms"
                required
                value={formData.terms}
                onValueChange={handleTermsChange}
                disabled={isLoading}
                dict={dict}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="terms-no" />
                  <Label htmlFor="terms-no">{dict?.animalAnalysis.personalInfo.no}</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="terms-yes" />
                  <Label htmlFor="terms-yes">{dict?.animalAnalysis.personalInfo.yes}</Label>
                </div>
              </RadioGroup>
              {termsError && (
                <p className="text-sm text-destructive mt-1">{termsError}</p>
              )}
            </div>
          </div>

          <div className="flex justify-between">
            <Button
              variant="outline"
              type="button"
              onClick={handleBack}
              disabled={isLoading}
            >
              {dict?.animalAnalysis.personalInfo.back}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? dict?.animalAnalysis.personalInfo.loading : dict?.animalAnalysis.personalInfo.submit}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
