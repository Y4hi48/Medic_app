"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Loader } from "@/components/ui/loader";
import { Typography } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { signIn } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { Dictionary } from "@/types/dictionary";
import { useRouter } from 'next/navigation';

interface VerifySignInFormProps {
    token: string;
    locale: string;
    dict: Dictionary;
}

export default function VerifySignInForm({ token, locale, dict }: VerifySignInFormProps) {
    const [error, setError] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const verifyAndSignIn = async () => {
            try {
                // Verify token first
                const verifyResponse = await fetch('/api/auth/verify-signin', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ token }),
                });

                if (!verifyResponse.ok) {
                    throw new Error('Invalid token');
                }

                const { email } = await verifyResponse.json();

                // Sign in with credentials provider using magic token
                const result = await signIn('credentials', {
                    email,
                    magicToken: token,
                    redirect: false,
                });

                if (result?.error) {
                    throw new Error(result.error);
                }

                const params = new URLSearchParams(window.location.search);
                const callbackUrl = params.get("callbackUrl");

                // Check if user is admin and redirect accordingly
                const response = await fetch('/api/auth/session');
                const session = await response.json();

                const defaultRedirect = session?.user?.role === 'ADMIN'
                    ? `/${locale}/admin-dashboard`  // Redirect admins to admin dashboard
                    : `/${locale}/recent-activities`;  // Regular users to recent activities
                window.location.href = callbackUrl || defaultRedirect;
                return;
            } catch (error) {
                console.error('Error signing in:', error);
                setError(true);
                setIsLoading(false);
            }
        };

        verifyAndSignIn();
    }, [token, locale, router]);

    if (error) {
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
                                <Link href={`/${locale}/signin`}>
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
        <div className="flex h-full flex-col">
            <div className="flex flex-1 items-center justify-center">
                <Card className="w-full max-w-md lg:max-w-lg lg:p-6">
                    <CardHeader className="flex flex-col items-center justify-center gap-2">
                        <CardTitle>{dict.signin.verifying}</CardTitle>
                    </CardHeader>
                    <CardContent className="mt-8 text-center">
                        {isLoading && <Loader size={40} className="mx-auto" />}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
} 