"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Dictionary } from "@/types/dictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { useSession } from "next-auth/react";
import { User } from "lucide-react";
import { useServerConfig } from "@/lib/server-config-provider";

interface PersonalInfoProps {
    dict: Dictionary;
    lang: ValidLocale;
}

export default function PersonalInfo({ dict, lang }: PersonalInfoProps) {
    const router = useRouter();
    const { data: session } = useSession();
    const { serverConfig } = useServerConfig();
    const [emailError, setEmailError] = useState<string>("");
    const [termsError, setTermsError] = useState<string>("");
    const [isLoading, setIsLoading] = useState(false);

    const [formData, setFormData] = useState({
        firstname: "",
        lastname: "",
        email: "",
        confirmEmail: "",
        terms: "",
        terms2: "",
    });

    const [isFormValid, setIsFormValid] = useState(false);

    // Pre-populate form with user session data
    useEffect(() => {
        if (session?.user) {
            const userEmail = session.user.email || "";
            const userName = session.user.name || "";
            const [firstName, ...lastNameParts] = userName.split(" ");
            const lastName = lastNameParts.join(" ");

            setFormData(prev => ({
                ...prev,
                firstname: firstName || "",
                lastname: lastName || "",
                email: userEmail,
                confirmEmail: userEmail,
            }));
        }
    }, [session]);

    useEffect(() => {
        const isValid =
            formData.firstname !== "" &&
            formData.lastname !== "" &&
            formData.email !== "" &&
            formData.confirmEmail !== "" &&
            formData.email === formData.confirmEmail &&
            formData.terms === "yes" &&
            formData.terms2 === "yes";

        setIsFormValid(isValid);

        // Save form data as draft in LocalStorage whenever it changes
        if (formData.firstname || formData.lastname || formData.email) {
            localStorage.setItem("personalInfoDraft", JSON.stringify(formData));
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

    const handleTermsChange2 = (value: string) => {
        setFormData((prev) => ({ ...prev, terms2: value }));
        setTermsError("");
    };

    const checkOngoingSurvey = async () => {
        try {
            const response = await fetch("/api/survey/check-ongoing", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: formData.email }),
            });

            const data = await response.json();
            if (data.surveys && data.surveys.length > 0) {
                const paidSurvey = data.surveys[0];

                // Store personal info in LocalStorage
                const personalInfo = {
                    email: formData.email,
                    nameandfirstname: `${formData.lastname} ${formData.firstname}`,
                    firstname: formData.firstname,
                    lastname: formData.lastname
                };
                localStorage.setItem("personalInfo", JSON.stringify(personalInfo));
                localStorage.setItem("survey_id", paidSurvey.survey_id);
                localStorage.setItem("paymentStatus", "PAID");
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
                toast.error(dict?.launchAnalysis.personalInfo.errors.emailMismatch);
                setEmailError(dict?.launchAnalysis.personalInfo.errors.emailMismatch);
                return;
            }

            if (formData.terms !== "yes") {
                toast.error(dict?.launchAnalysis.personalInfo.errors.termsRequired);
                setTermsError(dict?.launchAnalysis.personalInfo.errors.termsRequired);
                return;
            }

            if (formData.terms2 !== "yes") {
                toast.error(dict?.launchAnalysis.personalInfo.errors.termsRequired);
                setTermsError(dict?.launchAnalysis.personalInfo.errors.termsRequired);
                return;
            }

            return;
        }

        setIsLoading(true);

        try {
            // Check for ongoing paid survey first
            const hasOngoing = await checkOngoingSurvey();
            if (!hasOngoing) {
                await handleStartNewSurvey();
            } else {
                // Navigate to survey step 1 in protected route
                router.push(`/${lang}/analysis/launch-analysis/survey/step1`);
            }
        } catch (error) {
            console.error("Error submitting form:", error);
            toast.error(dict?.launchAnalysis?.personalInfo?.errors?.createSurvey);
        } finally {
            setIsLoading(false);
        }
    };

    const handleBack = () => {
        // Save current form state before navigating back
        if (formData.firstname || formData.lastname || formData.email) {
            localStorage.setItem("personalInfoDraft", JSON.stringify(formData));
        }
        // Don't clear PDF data and survey_id when going back
        const pdfData = localStorage.getItem("pdfFileData");
        const pdfFileName = localStorage.getItem("pdfFileName");
        const pdfFileSize = localStorage.getItem("pdfFileSize");
        const pdfPassword = localStorage.getItem("pdfPassword");
        const surveyId = localStorage.getItem("survey_id");

        // Clear other data except PDF-related data and survey_id
        Object.keys(localStorage).forEach(localStorageName => {
            if (!['pdfFileName', 'pdfFileSize', 'pdfPassword', 'personalInfoDraft', 'survey_id'].includes(localStorageName)) {
                localStorage.removeItem(localStorageName);
            }
        });

        // Restore PDF data and survey_id
        if (pdfData) localStorage.setItem("pdfFileData", pdfData);
        if (pdfFileName) localStorage.setItem("pdfFileName", pdfFileName);
        if (pdfFileSize) localStorage.setItem("pdfFileSize", pdfFileSize);
        if (pdfPassword) localStorage.setItem("pdfPassword", pdfPassword);
        if (surveyId) localStorage.setItem("survey_id", surveyId);

        router.push(`/${lang}/analysis/launch-analysis`);
    };

    const handleStartNewSurvey = async () => {
        setIsLoading(true);

        try {
            // Get the PDF data from localStorage
            const pdfData = localStorage.getItem("pdfFileData");
            const pdfFileSize = localStorage.getItem("pdfFileSize");

            console.log("PDF Data:", pdfData);
            console.log("PDF File Size:", pdfFileSize);
            if (!pdfData || !pdfFileSize) {
                toast.error(dict?.launchAnalysis.personalInfo.errors.missingPdf);
                setIsLoading(false);
                return;
            }

            // Create the survey first to get the survey_id
            const createResponse = await fetch("/api/survey/initial", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: formData.email,
                    nameandfirstname: `${formData.lastname} ${formData.firstname}`,
                    firstname: formData.firstname,
                    lastname: formData.lastname,
                    pdfFileName: `${formData.email}.pdf`,
                    pdfFileData: pdfData,
                    pdfPassword: localStorage.getItem("pdfPassword") || "",
                    locale: lang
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
            localStorage.setItem("personalInfo", JSON.stringify(personalInfo));
            localStorage.setItem("survey_id", surveyId);

            // Upload the PDF with the survey_id as filename
            const uploadFormData = new FormData();
            const byteCharacters = atob(pdfData.split(',')[1] || pdfData);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: 'application/pdf' });
            uploadFormData.append("file", blob, `${surveyId}.pdf`);

            const uploadResponse = await fetch("/api/pdf/uploadSingleFile", {
                method: "POST",
                body: uploadFormData,
            });

            await uploadResponse.text();

            // Navigate to protected payment route
            router.push(`/${lang}/analysis/launch-analysis/payment`);
        } catch (error) {
            console.error("Error creating survey:", error);
            toast.error(dict?.launchAnalysis.personalInfo.errors.createSurvey);
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <h1 className="text-2xl font-bold">
                    {dict?.analysis.page.launchAnalysis.title}
                </h1>
                <p className="text-muted-foreground">
                    {dict?.analysis.page.launchAnalysis.description}
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <User className="h-5 w-5" />
                        Personal Information
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-4">
                            <div className="flex flex-col gap-4 md:grid md:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="firstname">
                                        {dict?.launchAnalysis.personalInfo.firstname} <span className="text-red-500">*</span>
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        {dict?.launchAnalysis.personalInfo.firstnameDescription}
                                    </p>
                                    <Input
                                        id="firstname"
                                        name="firstname"
                                        required
                                        value={formData.firstname}
                                        onChange={handleInputChange}
                                        disabled={isLoading}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="lastname">
                                        {dict?.launchAnalysis.personalInfo.lastname} <span className="text-red-500">*</span>
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        {dict?.launchAnalysis.personalInfo.lastnameDescription}
                                    </p>
                                    <Input
                                        id="lastname"
                                        name="lastname"
                                        required
                                        value={formData.lastname}
                                        onChange={handleInputChange}
                                        disabled={isLoading}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="email">
                                        {dict?.launchAnalysis.personalInfo.email} <span className="text-red-500">*</span>
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        {dict?.launchAnalysis.personalInfo.emailDescription}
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
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="confirmEmail">
                                        {dict?.launchAnalysis.personalInfo.confirmEmail} <span className="text-red-500">*</span>
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        {dict?.launchAnalysis.personalInfo.emailDescription}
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
                                    />
                                    {emailError && (
                                        <p className="text-sm text-destructive mt-1">{emailError}</p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2 pt-4">
                                <Label className="text-base">
                                    {dict?.launchAnalysis.personalInfo.confirm3}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <RadioGroup
                                    className="flex gap-2"
                                    name="terms2"
                                    required
                                    value={formData.terms2}
                                    onValueChange={handleTermsChange2}
                                    disabled={isLoading}
                                >
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="no" id="terms2-no" />
                                        <Label htmlFor="terms2-no">{dict?.launchAnalysis.personalInfo.no}</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="yes" id="terms2-yes" />
                                        <Label htmlFor="terms2-yes">{dict?.launchAnalysis.personalInfo.yes}</Label>
                                    </div>
                                </RadioGroup>
                            </div>

                            <div className="space-y-2 pt-4">
                                <Label className="text-base">
                                    {dict?.launchAnalysis.personalInfo.confirm1}
                                    <Link
                                        href={serverConfig === "US" ? dict?.launchAnalysis.personalInfo.urlTermsUS : dict?.launchAnalysis.personalInfo.urlTermsEU}
                                        target="_blank"
                                        className="text-primary underline"
                                    >
                                        {dict?.launchAnalysis.personalInfo.terms}
                                    </Link>{" "}
                                    {dict?.launchAnalysis.personalInfo.confirm2}
                                    <Link
                                        href={serverConfig === "US" ? dict?.launchAnalysis.personalInfo.urlPrivacyUS : dict?.launchAnalysis.personalInfo.urlPrivacyEU}
                                        target="_blank"
                                        className="text-primary underline"
                                    >
                                        {dict?.launchAnalysis.personalInfo.privacy}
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
                                >
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="no" id="terms-no" />
                                        <Label htmlFor="terms-no">{dict?.launchAnalysis.personalInfo.no}</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="yes" id="terms-yes" />
                                        <Label htmlFor="terms-yes">{dict?.launchAnalysis.personalInfo.yes}</Label>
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
                                {dict?.launchAnalysis.personalInfo.back}
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? dict?.launchAnalysis.personalInfo.loading : dict?.launchAnalysis.personalInfo.submit}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
} 