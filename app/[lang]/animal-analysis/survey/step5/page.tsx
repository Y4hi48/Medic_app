import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { Loader } from "lucide-react";
import { Suspense } from "react";
import Step5 from "./step5";
import AnimalSurveyHeader from "@/components/nav/animal-survey-header";

interface PageProps {
    params: Promise<{ lang: ValidLocale }>;
}

export default async function Step5Page({ params }: PageProps) {
    const { lang } = await params;
    const dict = await getDictionary(lang);

    return (
        <Suspense fallback={<Loader size={40} className="m-auto" />}>
            <AnimalSurveyHeader dict={dict} />
            <div className="mt-32">
                <Step5 dict={dict} />
            </div>
        </Suspense>
    );
}
