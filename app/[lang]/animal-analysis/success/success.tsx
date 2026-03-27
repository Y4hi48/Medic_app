"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/lang/language-provider";
import { Dictionary } from "@/types/dictionary";

export default function Success({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const verifyPayment = async () => {
      const sessionId = searchParams?.get("animalAnalysis_session_id") || null;
      const surveyId = searchParams?.get("animalAnalysis_survey_id") || null;
      const pdfFileName = searchParams?.get("animalAnalysis_pdfFileName") || null;
      const pdfFileSize = searchParams?.get("animalAnalysis_pdfFileSize") || null;
      const pdfPassword = searchParams?.get("animalAnalysis_pdfPassword") || null;
      const personalInfoStr = searchParams?.get("animalAnalysis_personalInfo") || null;

      if (!sessionId || !surveyId) {
        console.error("Missing IDs:", { sessionId, surveyId });
        toast.error(dict?.animalAnalysis.paymentSuccess.messages.missingIds);
        router.push(`/${locale}/animal-analysis`);
        return;
      }

      try {
        // Restore all data from URL parameters to localStorage
        if (personalInfoStr) {
          const personalInfo = JSON.parse(decodeURIComponent(personalInfoStr));
          localStorage.setItem("animalAnalysis_personalInfo", JSON.stringify(personalInfo));
        }
        if (pdfFileName) localStorage.setItem("animalAnalysis_pdfFileName", decodeURIComponent(pdfFileName));
        if (pdfFileSize) localStorage.setItem("animalAnalysis_pdfFileSize", decodeURIComponent(pdfFileSize));
        if (pdfPassword) localStorage.setItem("animalAnalysis_pdfPassword", decodeURIComponent(pdfPassword));
        localStorage.setItem("animalAnalysis_session_id", sessionId);
        localStorage.setItem("animalAnalysis_survey_id", surveyId);

        // Verify the payment status directly with our API
        const response = await fetch("/api/animal-survey/verify-payment", {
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
        localStorage.setItem("animalAnalysis_paymentStatus", "PAID");

        // Show success message and redirect
        toast.success(dict?.animalAnalysis.paymentSuccess.messages.confirmed);

        // Redirect to step 1 after a short delay
        setTimeout(() => {
          router.push(`/${locale}/animal-analysis/survey/step1`);
        }, 1500);
      } catch (error) {
        console.error("Error verifying payment:", error);
        if (retryCount < 3) {
          setRetryCount((prev) => prev + 1);
          setTimeout(() => verifyPayment(), 2000);
        } else {
          toast.error(dict?.animalAnalysis.paymentSuccess.messages.verificationError);
          router.push(`/${locale}/animal-analysis`);
        }
      }
    };

    verifyPayment();
  }, [router, searchParams, retryCount, locale, dict]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      <p className="text-lg font-medium">
        {dict?.animalAnalysis.paymentSuccess.title}
        {retryCount > 0 && ` (${dict?.animalAnalysis.paymentSuccess.attempt.replace("{count}", retryCount.toString())})`}
      </p>
      <p className="text-sm text-muted-foreground">
        {dict?.animalAnalysis.paymentSuccess.description}
      </p>
    </div>
  );
}
