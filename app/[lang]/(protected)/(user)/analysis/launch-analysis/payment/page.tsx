import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { Loader } from "lucide-react";
import { Suspense } from "react";
import Payment from "./payment";

interface PageProps {
    params: Promise<{ lang: ValidLocale }>;
}

export default async function PaymentPage({ params }: PageProps) {
    const { lang } = await params;
    const dict = await getDictionary(lang);

    return (
        <Suspense fallback={<Loader size={40} className="m-auto" />}>
            <Payment dict={dict} lang={lang} />
        </Suspense>
    );
} 