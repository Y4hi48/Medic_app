import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { getDictionary } from "@/lib/lang/getDictionary";
import { verifyToken } from "@/lib/auth/token";
import { SetPasswordForm } from "./set-password-form";
import { ValidLocale } from "@/lib/lang/i18n";

interface PageProps {
    params: Promise<{ lang: string }>;
    searchParams: Promise<{ token?: string }>;
}

export default async function AuthSetPasswordPage({ params, searchParams }: PageProps) {
    const [resolvedParams, resolvedSearchParams] = await Promise.all([
        params,
        searchParams
    ]);

    const dict = await getDictionary(resolvedParams.lang as ValidLocale);
    const token = resolvedSearchParams?.token;

    const isValidToken = token ? await verifyToken(token) : false;

    if (!token || !isValidToken) {
        return (
            <div className="flex h-full flex-col">
                <div className="flex flex-1 items-center justify-center text-center">
                    <Card className="w-full max-w-md lg:max-w-lg lg:p-6">
                        <CardHeader className="flex flex-col items-center justify-center gap-2">
                            <CardTitle>{dict.setPassword.invalidToken}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Typography className="mb-6">
                                {dict.setPassword.invalidTokenMessage}
                            </Typography>
                            <Button asChild>
                                <Link href={`/${resolvedParams.lang}/signin`}>
                                    {dict.setPassword.backToSignIn}
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col">
            <div className="flex flex-1 items-center justify-center">
                <Card className="w-full max-w-md lg:max-w-lg lg:p-6">
                    <CardHeader className="flex flex-col items-center justify-center gap-2">
                        <CardTitle>{dict.setPassword.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <SetPasswordForm dict={dict} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}