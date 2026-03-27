"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dictionary } from "@/types/dictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import sanitizeHtml from "sanitize-html";
import { getPriceByCountry, formatPrice } from "@/lib/utils/price-config";
import { Loader } from "@/components/ui/loader";
import { useServerConfig } from "@/lib/server-config-provider";
import { replaceIconPlaceholders } from "@/lib/utils/icon-replacer";
import { CreditCard } from "lucide-react";

interface PaymentProps {
    dict: Dictionary;
    lang: ValidLocale;
}

export default function Payment({ dict, lang }: PaymentProps) {
    const { serverConfig } = useServerConfig();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [personalInfo, setPersonalInfo] = useState<{
        email: string;
        nameandfirstname: string;
    } | null>(null);
    const [surveyId, setSurveyId] = useState<string | null>(null);
    const [formattedPrice, setFormattedPrice] = useState<string>('');
    const [prevFormattedPrice, setPrevFormattedPrice] = useState<string>('');
    const [offerAmount, setOfferAmount] = useState<string>('');

    // Update price when server config changes
    useEffect(() => {
        const priceConfig = getPriceByCountry(serverConfig);
        const formatted = formatPrice(priceConfig.amount, priceConfig.symbol);
        const prevFormatted = formatPrice(priceConfig.prevAmount, priceConfig.symbol);
        const offerFormatted = formatPrice(priceConfig.offerAmount, priceConfig.symbol);
        setFormattedPrice(formatted);
        setPrevFormattedPrice(prevFormatted);
        setOfferAmount(offerFormatted);
    }, [lang, serverConfig]);

    // Replace price placeholder with formatted price and wrap in bold - select description based on server config
    // const priceDescriptionKey = serverConfig === 'US' ? 'priceDescriptionUS' : 'priceDescriptionEU';
    const priceDescriptionKey = 'priceDescriptionUS';
    const description = (dict?.launchAnalysis.payment[priceDescriptionKey] || "Description non disponible.")
        .replace('{{price}}', `<b>${formattedPrice || '...'}</b>`)
        .replace('{{prevPrice}}', `<s>${prevFormattedPrice || '...'}</s>`)
        .replace('{{offerAmount}}', `<b>${offerAmount || '...'}</b>`);

    // Replace icon placeholders with HTML img tags
    const descriptionWithIcons = replaceIconPlaceholders(description);

    const sanitizedDescription = sanitizeHtml(descriptionWithIcons, {
        allowedTags: ['b', 'br', 'p', 'ul', 'li', 'strong', 's', 'img'],
        allowedAttributes: {
            img: ['src', 'alt', 'class']
        },
    });

    useEffect(() => {
        const checkStatus = async () => {
            // Load personal info and survey ID from LocalStorage
            const storedInfo = localStorage.getItem("personalInfo");
            const storedSurveyId = localStorage.getItem("survey_id");

            // If we don't have the basic info, redirect to start
            if (!storedInfo || !storedSurveyId) {
                localStorage.removeItem("survey_id");
                localStorage.removeItem("paymentStatus");
                localStorage.removeItem("personalInfo");
                router.push(`/${lang}/analysis/launch-analysis`);
                return;
            }

            try {
                // Check survey status
                const response = await fetch("/api/survey/check-status", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ survey_id: storedSurveyId }),
                });

                const data = await response.json();

                if (!data.exists) {
                    // Survey doesn't exist, clear everything and redirect to start
                    localStorage.removeItem("survey_id");
                    localStorage.removeItem("paymentStatus");
                    localStorage.removeItem("personalInfo");
                    router.push(`/${lang}/analysis/launch-analysis`);
                    return;
                }

                // If payment is already done, redirect to survey
                if (data.survey.payment_status === "PAID") {
                    router.push(`/${lang}/analysis/launch-analysis/survey/step1`);
                    return;
                }

                // If we get here, set the info for display
                setPersonalInfo(JSON.parse(storedInfo));
                setSurveyId(storedSurveyId);
            } catch (error) {
                console.error("Error checking survey status:", error);
                toast.error(dict?.launchAnalysis.payment.errors.missingInfo);
                router.push(`/${lang}/analysis/launch-analysis`);
            }
        };

        checkStatus();
    }, [router, lang, dict]);

    const handlePayment = async () => {
        try {
            setIsLoading(true);
            const surveyId = localStorage.getItem("survey_id");
            const storedPersonalInfo = localStorage.getItem("personalInfo");
            const parsedPersonalInfo = storedPersonalInfo ? JSON.parse(storedPersonalInfo) : null;

            if (!surveyId || !parsedPersonalInfo?.email) {
                toast.error(dict?.launchAnalysis.payment.errors.missingInfo);
                setIsLoading(false);
                return;
            }

            const response = await fetch("/api/survey/payment", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: parsedPersonalInfo.email,
                    surveyId,
                    locale: lang,
                    personalInfo: {
                        email: parsedPersonalInfo.email,
                        nameandfirstname: parsedPersonalInfo.nameandfirstname,
                        firstname: parsedPersonalInfo.firstname,
                        lastname: parsedPersonalInfo.lastname
                    },
                    isProtectedRoute: true,
                    serverConfig: serverConfig
                }),
            });

            if (!response.ok) {
                throw new Error("Payment initiation failed");
            }

            const { url } = await response.json();
            if (url) {
                // No iframe logic needed in protected environment
                window.location.href = url;
            }
        } catch (error) {
            console.error("Payment error:", error);
            toast.error(dict?.launchAnalysis.payment.errors.paymentSession);
            setIsLoading(false);
        }
    };

    const handleBack = () => {
        router.push(`/${lang}/analysis/launch-analysis/personal-info`);
    };

    if (!personalInfo || !surveyId) {
        return null;
    }

    if (isLoading || !formattedPrice) {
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
                    <CardContent className="mt-4">
                        <div className="flex items-center justify-center min-h-[300px]">
                            <Loader className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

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
                        <CreditCard className="h-5 w-5" />
                        Payment Details
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <h3 className="text-lg font-medium">
                                {dict?.launchAnalysis.payment.summary}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-muted-foreground">
                                        {dict?.launchAnalysis.payment.name}
                                    </p>
                                    <p className="font-medium">{personalInfo.nameandfirstname}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">
                                        {dict?.launchAnalysis.payment.email}
                                    </p>
                                    <p className="font-medium">{personalInfo.email}</p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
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
                                {dict?.launchAnalysis.payment.back}
                            </Button>
                            <Button onClick={handlePayment} disabled={isLoading}>
                                {isLoading ? dict?.launchAnalysis.payment.loading : serverConfig === 'US' ? dict?.launchAnalysis.payment.submitUS : dict?.launchAnalysis.payment.submitEU}
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
} 