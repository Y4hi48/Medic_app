import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { getDictionary } from "@/lib/lang/getDictionary";
import { Suspense } from "react";
import { Loader } from "@/components/ui/loader";
import { Typography } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import VerifySignInForm from "./verify-signin-form";
import { ValidLocale } from "@/lib/lang/i18n";

interface PageProps {
    params: { lang: string };
    searchParams: { token?: string };
}

export default async function VerifySignInPage({ params, searchParams }: PageProps) {
    const dict = await getDictionary(params.lang as ValidLocale);
    const { token } = searchParams;

    if (!token) {
        return (
            <div className="flex h-full flex-col">
                <div className="flex flex-1 items-center justify-center text-center">
                    <Card className="w-full max-w-md lg:max-w-lg lg:p-6">
                        <CardHeader className="flex flex-col items-center justify-center gap-2">
                            <CardTitle>{dict.signin.invalidToken}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Typography className="mb-6">
                                {dict.signin.invalidTokenMessage}
                            </Typography>
                            <Button asChild>
                                <Link href={`/${params.lang}/signin`}>
                                    {dict.signin.tryAgain}
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <Suspense fallback={<Loader size={40} className="m-auto" />}>
            <div className="flex h-full flex-col">
                <div className="flex flex-1 items-center justify-center">
                    <Card className="w-full max-w-md lg:max-w-lg lg:p-6">
                        <CardHeader className="flex flex-col items-center justify-center gap-2">
                            <CardTitle>{dict.signin.verifying}</CardTitle>
                        </CardHeader>
                        <CardContent className="mt-8">
                            <VerifySignInForm
                                token={token}
                                locale={params.lang}
                                dict={dict}
                            />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </Suspense>
    );
} 