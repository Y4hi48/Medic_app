import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { Loader } from "lucide-react";
import { Suspense } from "react";
import PersonalInfo from "./personal-info";

interface PageProps {
    params: Promise<{ lang: ValidLocale }>;
}

export default async function PersonalInfoPage({ params }: PageProps) {
    const { lang } = await params;
    const dict = await getDictionary(lang);

    return (
        <Suspense fallback={<Loader size={40} className="m-auto" />}>
            <PersonalInfo dict={dict} lang={lang} />
        </Suspense>
    );
} 