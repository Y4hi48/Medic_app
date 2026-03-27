import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { Loader } from "lucide-react";
import { Suspense } from "react";
import Success from "./success";

interface PageProps {
    params: Promise<{ lang: ValidLocale }>;
}

export default async function SuccessPage({ params }: PageProps) {
    const { lang } = await params;
    const dict = await getDictionary(lang);

    return (
        <Suspense fallback={<Loader size={40} className="m-auto" />}>
            <Success dict={dict} lang={lang} />
        </Suspense>
    );
} 