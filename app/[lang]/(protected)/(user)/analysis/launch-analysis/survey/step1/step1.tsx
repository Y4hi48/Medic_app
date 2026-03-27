"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { StepsIndicator } from "@/components/utils/steps-indicator";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { Dictionary } from "@/types/dictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { findMatchingOption } from "@/lib/utils/survey-helpers";

type ReasonOption = {
    id: 'routine' | 'specific' | 'prenatal' | 'pregnancy' | 'other';
    key: 'routine' | 'specific' | 'prenatal' | 'pregnancy' | 'other';
};

type GenderOption = {
    id: 'female' | 'male';
    key: 'female' | 'male';
};

type FormData = {
    reason: ReasonOption['id'] | '';
    reasonOther: string;
    gender: GenderOption['id'] | '';
};

const reasonOptions: ReasonOption[] = [
    {
        id: "routine",
        key: "routine"
    },
    {
        id: "specific",
        key: "specific"
    },
    {
        id: "prenatal",
        key: "prenatal"
    },
    {
        id: "pregnancy",
        key: "pregnancy"
    },
    {
        id: "other",
        key: "other"
    },
];

const genderOptions: GenderOption[] = [
    {
        id: "female",
        key: "female"
    },
    {
        id: "male",
        key: "male"
    },
];

interface Step1Props {
    dict: Dictionary;
    lang: ValidLocale;
}

export default function Step1({ dict, lang }: Step1Props) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [formData, setFormData] = useState<FormData>({
        reason: "",
        reasonOther: "",
        gender: "",
    });
    const [isFormValid, setIsFormValid] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // First, handle survey_id from payment
    useEffect(() => {
        const survey_id = searchParams?.get("survey_id");
        if (survey_id) {
            localStorage.setItem("survey_id", survey_id);
        }
        setIsInitialized(true);
    }, [searchParams]);

    // Then check for payment after initialization
    useEffect(() => {
        if (isInitialized) {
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

            // Send notification email for new payment (only in production)
            const personalInfoStr = localStorage.getItem("personalInfo") || '{}';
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
    }, [router, isInitialized, lang, dict]);

    // Load saved data if exists
    useEffect(() => {
        const savedData = localStorage.getItem("step1");
        if (savedData) {
            try {
                const parsed = JSON.parse(savedData);

                const savedReason = findMatchingOption(
                    reasonOptions,
                    parsed.raison?.[0],
                    "launchAnalysis.survey.step1.options.reasons",
                    dict,
                    "other"
                );

                const savedGender = findMatchingOption(
                    genderOptions,
                    parsed.sexe?.[0],
                    "launchAnalysis.survey.step1.options.gender",
                    dict
                );

                setFormData({
                    reason: savedReason?.id || "",
                    reasonOther: !savedReason || savedReason.id === "other" ? parsed.raison[0].fr : "",
                    gender: savedGender?.id || "",
                });
            } catch (error) {
                console.error("Error parsing saved step1 data:", error);
            }
        }
    }, [dict]);

    // Save data whenever it changes
    useEffect(() => {
        if (formData.reason) {
            // Transform the data to match the template format
            const formattedData = {
                raison: [{
                    en: formData.reason === "other"
                        ? formData.reasonOther
                        : dict?.launchAnalysis.survey.step1.options.reasons[formData.reason as keyof typeof dict.launchAnalysis.survey.step1.options.reasons] || "",
                    fr: formData.reason === "other"
                        ? formData.reasonOther
                        : dict?.launchAnalysis.survey.step1.options.reasons[formData.reason as keyof typeof dict.launchAnalysis.survey.step1.options.reasons] || ""
                }],
                sexe: [{
                    en: dict?.launchAnalysis.survey.step1.options.gender[formData.gender as keyof typeof dict.launchAnalysis.survey.step1.options.gender] || "",
                    fr: dict?.launchAnalysis.survey.step1.options.gender[formData.gender as keyof typeof dict.launchAnalysis.survey.step1.options.gender] || ""
                }]
            };

            // Store in LocalStorage for later use
            localStorage.setItem("step1", JSON.stringify(formattedData));
        }
    }, [formData, dict]);

    useEffect(() => {
        const isValid =
            formData.gender !== "" &&
            formData.reason !== "" &&
            (formData.reason !== "other" ||
                (formData.reason === "other" && formData.reasonOther?.trim() !== ""));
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

            // Format the data
            const formattedData = {
                raison: [{
                    en: formData.reason === "other"
                        ? formData.reasonOther
                        : dict?.launchAnalysis.survey.step1.options.reasons[formData.reason as keyof typeof dict.launchAnalysis.survey.step1.options.reasons] || "",
                    fr: formData.reason === "other"
                        ? formData.reasonOther
                        : dict?.launchAnalysis.survey.step1.options.reasons[formData.reason as keyof typeof dict.launchAnalysis.survey.step1.options.reasons] || ""
                }],
                sexe: [{
                    en: dict?.launchAnalysis.survey.step1.options.gender[formData.gender as keyof typeof dict.launchAnalysis.survey.step1.options.gender] || "",
                    fr: dict?.launchAnalysis.survey.step1.options.gender[formData.gender as keyof typeof dict.launchAnalysis.survey.step1.options.gender] || ""
                }],
                status: "IN_PROGRESS"
            };

            const response = await fetch("/api/survey/update", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    survey_id,
                    step: 1,
                    data: {
                        raison: formData.reason === "other"
                            ? formData.reasonOther
                            : dict?.launchAnalysis.survey.step1.options.reasons[formData.reason as keyof typeof dict.launchAnalysis.survey.step1.options.reasons] || "",
                        sexe: dict?.launchAnalysis.survey.step1.options.gender[formData.gender as keyof typeof dict.launchAnalysis.survey.step1.options.gender] || "",
                        status: "IN_PROGRESS"
                    }
                }),
            });

            if (!response.ok) {
                throw new Error("Failed to update survey");
            }

            // Save step1 data in LocalStorage
            localStorage.setItem("step1", JSON.stringify(formattedData));

            // Navigate to protected route
            router.push(`/${lang}/analysis/launch-analysis/survey/step2`);
        } catch (error) {
            console.error("Error updating survey:", error);
            toast.error(dict?.launchAnalysis.survey.errors.updateFailed);
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const initializeStep = () => {
            // Get personalInfo from URL parameters
            const urlParams = new URLSearchParams(window.location.search);
            const personalInfoStr = urlParams.get('personalInfo');
            const survey_id = urlParams.get('survey_id');
            const paymentStatus = urlParams.get('paymentStatus');

            if (personalInfoStr) {
                try {
                    const personalInfo = JSON.parse(decodeURIComponent(personalInfoStr));
                    localStorage.setItem('personalInfo', JSON.stringify(personalInfo));
                } catch (error) {
                    console.error('Error parsing personalInfo from URL:', error);
                }
            }

            if (survey_id) {
                try {
                    localStorage.setItem('survey_id', survey_id);
                } catch (error) {
                    console.error('Error setting survey_id in LocalStorage:', error);
                }
            }

            if (paymentStatus) {
                try {
                    localStorage.setItem('paymentStatus', paymentStatus);
                } catch (error) {
                    console.error('Error setting paymentStatus in LocalStorage:', error);
                }
            }
        };

        initializeStep();
    }, []);

    return (
        <div className="space-y-6 py-8">
            <StepsIndicator dict={dict} isProtectedRoute={true} />

            <Card>
                <CardContent className="mt-4">
                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* Reason Section */}
                        <div className="space-y-4">
                            <Label className="text-base font-semibold">
                                {dict?.launchAnalysis.survey.step1.reason} <span className="text-red-500">*</span>
                            </Label>
                            <RadioGroup
                                className="space-y-3"
                                value={formData.reason}
                                disabled={isLoading}
                                required
                                name="reason"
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
                                            {dict?.launchAnalysis.survey.step1.options.reasons[option.key]}
                                        </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                            {formData.reason === "other" && (
                                <div className="mt-2">
                                    <Textarea
                                        placeholder={dict?.launchAnalysis.survey.step1.reasonOtherPlaceholder}
                                        value={formData.reasonOther || ""}
                                        onChange={(e) =>
                                            setFormData((prev) => ({
                                                ...prev,
                                                reasonOther: e.target.value,
                                            }))
                                        }
                                        required
                                    />
                                </div>
                            )}
                        </div>

                        {/* Gender Section */}
                        <div className="space-y-4">
                            <Label className="text-base font-semibold">
                                {dict?.launchAnalysis.survey.step1.sex} <span className="text-red-500">*</span>
                            </Label>
                            <RadioGroup
                                className="space-y-3"
                                value={formData.gender}
                                disabled={isLoading}
                                required
                                name="gender"
                                onValueChange={(value: GenderOption['id']) =>
                                    setFormData((prev) => ({ ...prev, gender: value }))
                                }
                            >
                                {genderOptions.map((option) => (
                                    <div key={option.id} className="flex items-center space-x-2">
                                        <RadioGroupItem
                                            value={option.id}
                                            id={`gender-${option.id}`}
                                        />
                                        <Label htmlFor={`gender-${option.id}`}>
                                            {dict?.launchAnalysis.survey.step1.options.gender[option.key]}
                                        </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>

                        <div className="flex justify-end">
                            <Button type="submit" disabled={!isFormValid || isLoading}>
                                {isLoading ? dict?.launchAnalysis.survey.step1.loading : dict?.launchAnalysis.survey.step1.submit}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
} 