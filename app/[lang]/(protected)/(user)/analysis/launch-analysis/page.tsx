import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { Dictionary } from "@/types/dictionary";
import { Loader } from "lucide-react";
import { Suspense } from "react";
import PDFUpload from "./pdf-upload";

interface PageProps {
    params: Promise<{ lang: ValidLocale }>;
}

export default async function ProtectedLaunchAnalysisPage({ params }: PageProps) {
    const { lang } = await params;
    const dict = await getDictionary(lang) as Dictionary;

    return (
        <Suspense fallback={<Loader size={40} className="m-auto" />}>
            <PDFUpload dict={dict} lang={lang} />
        </Suspense>
    );
} 