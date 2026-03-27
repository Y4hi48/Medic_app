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
      const sessionId = searchParams?.get("session_id");
      const surveyId = searchParams?.get("survey_id");
      const pdfFileName = searchParams?.get("pdfFileName");
      const pdfFileSize = searchParams?.get("pdfFileSize");
      const pdfPassword = searchParams?.get("pdfPassword");
      const personalInfoStr = searchParams?.get("personalInfo");

      if (!sessionId || !surveyId) {
        console.error("Missing IDs:", { sessionId, surveyId });
        toast.error(dict?.launchAnalysis.paymentSuccess.messages.missingIds);
        router.push(`/${locale}/launch-analysis`);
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

        // Show success message and redirect
        toast.success(dict?.launchAnalysis.paymentSuccess.messages.confirmed);

        // Redirect to step 1 after a short delay
        setTimeout(() => {
          router.push(`/${locale}/launch-analysis/survey/step1`);
        }, 1500);
      } catch (error) {
        console.error("Error verifying payment:", error);
        if (retryCount < 3) {
          setRetryCount((prev) => prev + 1);
          setTimeout(() => verifyPayment(), 2000);
        } else {
          toast.error(dict?.launchAnalysis.paymentSuccess.messages.verificationError);
          router.push(`/${locale}/launch-analysis`);
        }
      }
    };

    verifyPayment();
  }, [router, searchParams, retryCount, locale, dict]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      <p className="text-lg font-medium">
        {dict?.launchAnalysis.paymentSuccess.title}
        {retryCount > 0 && ` (${dict?.launchAnalysis.paymentSuccess.attempt.replace("{count}", retryCount.toString())})`}
      </p>
      <p className="text-sm text-muted-foreground">
        {dict?.launchAnalysis.paymentSuccess.description}
      </p>
    </div>
  );
}
