"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dictionary } from "@/types/dictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { CheckCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface SuccessProps {
    dict: Dictionary;
    lang: ValidLocale;
}

export default function Success({ dict, lang }: SuccessProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        const verifyPayment = async () => {
            const sessionId = searchParams?.get("session_id");
            const surveyId = searchParams?.get("survey_id");
            const pdfFileName = searchParams?.get("pdfFileName");
            const pdfFileSize = searchParams?.get("pdfFileSize");
            const pdfPassword = searchParams?.get("pdfPassword");
            const personalInfoStr = searchParams?.get("personalInfo");

            if (!sessionId || !surveyId) {
                console.error("Missing IDs:", { sessionId, surveyId });
                toast.error(dict?.launchAnalysis.paymentSuccess.messages.missingIds);
                router.push(`/${lang}/analysis/launch-analysis`);
                return;
            }

            try {
                // Restore all data from URL parameters to localStorage
                if (personalInfoStr) {
                    const personalInfo = JSON.parse(decodeURIComponent(personalInfoStr));
                    localStorage.setItem("personalInfo", JSON.stringify(personalInfo));
                }
                if (pdfFileName) localStorage.setItem("pdfFileName", decodeURIComponent(pdfFileName));
                if (pdfFileSize) localStorage.setItem("pdfFileSize", decodeURIComponent(pdfFileSize));
                if (pdfPassword) localStorage.setItem("pdfPassword", decodeURIComponent(pdfPassword));
                localStorage.setItem("session_id", sessionId);
                localStorage.setItem("survey_id", surveyId);

                // Verify the payment status directly with our API
                const response = await fetch("/api/survey/verify-payment", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        sessionId,
                        surveyId,
                    }),
                });

                if (!response.ok) {
                    const errorData = await response.text();
                    console.error("Payment verification error:", errorData);
                    throw new Error("Failed to verify payment");
                }

                const data = await response.json();

                if (!data.success) {
                    if (retryCount < 3) {
                        setRetryCount((prev) => prev + 1);
                        setTimeout(() => verifyPayment(), 2000);
                        return;
                    }
                    throw new Error("Payment not confirmed");
                }

                // Store payment status in LocalStorage
                localStorage.setItem("paymentStatus", "PAID");

                // Show success message and redirect to analysis dashboard
                toast.success(dict?.launchAnalysis.paymentSuccess.messages.confirmed);

                // Redirect to survey step 1 in protected route after a short delay
                setTimeout(() => {
                    router.push(`/${lang}/analysis/launch-analysis/survey/step1`);
                }, 1500);
            } catch (error) {
                console.error("Error verifying payment:", error);
                if (retryCount < 3) {
                    setRetryCount((prev) => prev + 1);
                    setTimeout(() => verifyPayment(), 2000);
                } else {
                    toast.error(dict?.launchAnalysis.paymentSuccess.messages.verificationError);
                    router.push(`/${lang}/analysis/launch-analysis`);
                }
            }
        };

        verifyPayment();
    }, [router, searchParams, retryCount, lang, dict]);

    return (
        <div className="space-y-6">
            <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-col items-center justify-center space-y-4 min-h-[300px]">
                        <div className="relative">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                            <CheckCircle className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 h-6 w-6 text-primary" />
                        </div>
                        <div className="text-center space-y-2">
                            <p className="text-lg font-medium">
                                {dict?.launchAnalysis.paymentSuccess.title}
                                {retryCount > 0 && ` (${dict?.launchAnalysis.paymentSuccess.attempt.replace("{count}", retryCount.toString())})`}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {dict?.launchAnalysis.paymentSuccess.description}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
} 