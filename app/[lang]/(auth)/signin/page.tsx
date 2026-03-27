import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { getDictionary } from "@/lib/lang/getDictionary";
import { Suspense } from "react";
import { Loader } from "@/components/ui/loader";
import SignInForm from "./signin-form";
import { ValidLocale } from "@/lib/lang/i18n";

interface PageProps {
    params: Promise<{ lang: ValidLocale }>;
}

export default async function SignInPage({ params }: PageProps) {
    const { lang } = await params;
    const dict = await getDictionary(lang);

    return (
        <Suspense fallback={<Loader size={40} className="m-auto" />}>
            <div className="flex h-full flex-col">
                <div className="flex flex-1 items-center justify-center">
                    <Card className="w-full max-w-md lg:max-w-lg lg:p-6">
                        <CardHeader className="flex flex-col items-center justify-center gap-2">
                            <CardTitle>{dict.signin.title}</CardTitle>
                        </CardHeader>
                        <CardContent className="mt-8">
                            <SignInForm dict={dict} />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </Suspense>
    );
}