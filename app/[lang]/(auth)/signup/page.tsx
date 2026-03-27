import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { getDictionary } from "@/lib/lang/getDictionary";
import SignUpForm from "./signup-form";
import { Suspense } from "react";
import { Loader } from "@/components/ui/loader";
import { ValidLocale } from "@/lib/lang/i18n";

interface PageProps {
    params: Promise<{ lang: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function AuthSignUpPage({ params, searchParams }: PageProps) {
    const resolvedParams = await params;
    const resolvedSearchParams = await searchParams;
    const dict = await getDictionary(resolvedParams.lang as ValidLocale);

    // Extract email and name from search params
    const email = typeof resolvedSearchParams.email === 'string' ? resolvedSearchParams.email : '';
    const name = typeof resolvedSearchParams.name === 'string' ? resolvedSearchParams.name : '';

    console.log('🔍 Page-level search params:', { email, name, allParams: resolvedSearchParams });

    return (
        <Suspense fallback={<Loader size={40} className="m-auto" />}>
            <div className="flex h-full flex-col">
                <div className="flex flex-1 items-center justify-center">
                    <Card className="w-full max-w-md lg:max-w-lg lg:p-6">
                        <CardHeader className="flex flex-col items-center justify-center gap-2">
                            <CardTitle>{dict.signup.title}</CardTitle>
                        </CardHeader>
                        <CardContent className="mt-8">
                            <SignUpForm dict={dict} initialEmail={email} initialName={name} />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </Suspense>
    );
}