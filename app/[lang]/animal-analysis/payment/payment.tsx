"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  // CardDescription,
  // CardHeader,
  // CardTitle,
} from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/lang/language-provider";
import { Dictionary } from "@/types/dictionary";
import sanitizeHtml from "sanitize-html";

export default function Payment({ dict }: { dict: Dictionary }) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [personalInfo, setPersonalInfo] = useState<{
    email: string;
    nameandfirstname: string;
  } | null>(null);
  const [surveyId, setSurveyId] = useState<string | null>(null);
  const sanitizedDescription = sanitizeHtml(
    dict?.animalAnalysis.payment.priceDescription || "Description non disponible.",
    {
      allowedTags: ['b', 'br', 'p', 'ul', 'li', 'strong'],
      allowedAttributes: {},
    }
  );

  useEffect(() => {
    const checkStatus = async () => {
      // Load personal info and survey ID from LocalStorage
      const storedInfo = localStorage.getItem("animalAnalysis_personalInfo");
      const storedSurveyId = localStorage.getItem("animalAnalysis_survey_id");

      // If we don't have the basic info, redirect to start
      if (!storedInfo || !storedSurveyId) {
        localStorage.removeItem("animalAnalysis_survey_id");
        localStorage.removeItem("animalAnalysis_paymentStatus");
        localStorage.removeItem("animalAnalysis_personalInfo");
        router.push(`/${locale}/animal-analysis`);
        return;
      }

      try {
        // Check survey status
        const response = await fetch("/api/animal-survey/check-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ survey_id: storedSurveyId }),
        });

        const data = await response.json();

        if (!data.exists) {
          // Survey doesn't exist, clear everything and redirect to start
          localStorage.removeItem("animalAnalysis_survey_id");
          localStorage.removeItem("animalAnalysis_paymentStatus");
          localStorage.removeItem("animalAnalysis_personalInfo");
          router.push(`/${locale}/animal-analysis`);
          return;
        }

        // If payment is already done, redirect to survey
        if (data.survey.payment_status === "PAID") {
          router.push(`/${locale}/animal-analysis/survey/step1`);
          return;
        }

        // If we get here, set the info for display
        setPersonalInfo(JSON.parse(storedInfo));
        setSurveyId(storedSurveyId);
      } catch (error) {
        console.error("Error checking survey status:", error);
        toast.error(dict?.animalAnalysis.payment.errors.missingInfo);
        router.push(`/${locale}/animal-analysis`);
      }
    };

    checkStatus();
  }, [router, locale, dict]);

  const handlePayment = async () => {
    try {
      setIsLoading(true);
      const surveyId = localStorage.getItem("animalAnalysis_survey_id");
      const storedPersonalInfo = localStorage.getItem("animalAnalysis_personalInfo");
      const parsedPersonalInfo = storedPersonalInfo ? JSON.parse(storedPersonalInfo) : null;

      if (!surveyId || !parsedPersonalInfo?.email) {
        toast.error(dict?.animalAnalysis.payment.errors.missingInfo);
        setIsLoading(false);
        return;
      }

      const response = await fetch("/api/animal-survey/payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: parsedPersonalInfo.email,
          surveyId,
          locale,
          pdfFileName: localStorage.getItem("animalAnalysis_pdfFileName"),
          pdfFileSize: localStorage.getItem("animalAnalysis_pdfFileSize"),
          pdfPassword: localStorage.getItem("animalAnalysis_pdfPassword"),
          personalInfo: {
            email: parsedPersonalInfo.email,
            nameandfirstname: parsedPersonalInfo.nameandfirstname,
            firstname: parsedPersonalInfo.firstname,
            lastname: parsedPersonalInfo.lastname
          }
        }),
      });

      if (!response.ok) {
        throw new Error("Payment initiation failed");
      }

      const { url } = await response.json();
      if (url) {
        // If we're in an iframe, redirect the parent window
        if (window.top && window.top !== window.self) {
          window.top.location.href = url;
        } else {
          // If not in an iframe, redirect current window
          window.location.href = url;
        }
      }
    } catch (error) {
      console.error("Payment error:", error);
      toast.error(dict?.animalAnalysis.payment.errors.paymentSession);
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    router.push(`/${locale}/animal-analysis/personal-info`);
  };

  if (!personalInfo || !surveyId) {
    return null;
  }

  return (
    <Card className="bg-card-survey border-border-card-survey border-4">
      {/* <CardHeader>
        <CardTitle>{dict?.animalAnalysis.payment.title}</CardTitle>
        <CardDescription>
          {dict?.animalAnalysis.payment.description}
        </CardDescription>
      </CardHeader> */}
      <CardContent className="mt-4">
        <div className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-lg font-medium">
              {dict?.animalAnalysis.payment.summary}
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">
                  {dict?.animalAnalysis.payment.name}
                </p>
                <p className="font-medium">{personalInfo.nameandfirstname}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  {dict?.animalAnalysis.payment.email}
                </p>
                <p className="font-medium">{personalInfo.email}</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {/* <h3 className="text-lg font-medium">
              {dict?.animalAnalysis.payment.price}
            </h3> */}
            {/* <p className="text-2xl font-bold">6,90 €</p> */}
            {/* <p className="text-sm text-muted-foreground">
              {dict?.animalAnalysis.payment.priceDescription}
            </p> */}
            <p className="text-sm text-muted-foreground text-justify"
              dangerouslySetInnerHTML={{ __html: sanitizedDescription }}></p>
          </div>

          <div className="flex flex-col md:flex-row gap-2 justify-between">
            <Button
              variant="outline"
              type="button"
              onClick={handleBack}
              disabled={isLoading}
            >
              {dict?.animalAnalysis.payment.back}
            </Button>
            <Button onClick={handlePayment} disabled={isLoading}>
              {isLoading ? dict?.animalAnalysis.payment.loading : dict?.animalAnalysis.payment.submit}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
