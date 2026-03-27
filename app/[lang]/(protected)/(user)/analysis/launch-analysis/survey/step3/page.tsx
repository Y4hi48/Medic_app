import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { Loader } from "lucide-react";
import { Suspense } from "react";
import Step3 from "./step3";
import SessionSurveyHeader from "@/components/nav/session-survey-header";


interface PageProps {
    params: Promise<{ lang: ValidLocale }>;
}

export default async function Step3Page({ params }: PageProps) {
    const { lang } = await params;
    const dict = await getDictionary(lang);

    return (
        <Suspense fallback={<Loader size={40} className="m-auto" />}>
            <SessionSurveyHeader dict={dict} />
            <Step3 dict={dict} lang={lang} />
        </Suspense>
    );
}
