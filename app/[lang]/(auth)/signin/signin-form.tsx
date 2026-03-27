"use client"

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, useZodForm } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Typography } from "@/components/ui/typography";
import { Divider } from "@/components/ui/divider";
import { Dictionary } from "@/types/dictionary";
import { AuthErrorCode } from "@/types/auth";
import { useState, useEffect } from "react";
import Link from "next/link";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { signIn } from "next-auth/react";
import { useLanguage } from "@/lib/lang/language-provider";
import { z } from "zod";

const SignInFormSchema = z.object({
    email: z.string().email(),
    password: z.string().optional(),
});

export default function SignInForm({ dict }: { dict: Dictionary }) {
    const { locale } = useLanguage();
    const [isUsingCredentials, setIsUsingCredentials] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const form = useZodForm({
        schema: SignInFormSchema,
        defaultValues: {
            email: "",
            password: "",
        },
    });

    // Update validation when mode changes
    useEffect(() => {
        form.clearErrors();
    }, [isUsingCredentials, form]);

    const onSubmit = async (data: z.infer<typeof SignInFormSchema>) => {
        try {
            setError(null);
            setIsLoading(true);

            if (isUsingCredentials) {
                const result = await signIn("credentials", {
                    email: data.email,
                    password: data.password,
                    redirect: false,
                });

                if (result?.error) {
                    setError(dict.auth.errors.INVALID_CREDENTIALS);
                    setIsLoading(false);
                    return;
                }

                if (result?.ok) {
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
                }
            } else {
                // Send magic link
                const response = await fetch('/api/auth/magic-link', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        email: data.email,
                        locale,
                    }),
                });

                if (!response.ok) {
                    const errorData = await response.json() as { code: AuthErrorCode; error: string };
                    setError(dict.auth.errors[errorData.code] || errorData.error);
                    setIsLoading(false);
                    return;
                }

                setSuccess(true);
            }
        } catch (error) {
            console.error("Sign in error:", error);
            setIsLoading(false);
            setError(dict.auth.errors.SEND_LINK_FAILED);
        }
    };

    const handleModeSwitch = () => {
        setIsUsingCredentials(!isUsingCredentials);
        if (isUsingCredentials) {
            form.setValue("password", "");
        }
        form.clearErrors();
        setError(null);
    };

    if (success && !isUsingCredentials) {
        return (
            <div className="text-center">
                <Typography variant="h2" className="mb-4">
                    {dict.signin.title}
                </Typography>
                <Typography className="mb-6">
                    {dict.signin.magicLinkSent}
                </Typography>
            </div>
        );
    }

    return (
        <Form form={form} onSubmit={onSubmit} className="space-y-4">
            {error && (
                <Typography variant="small" className="text-red-500">
                    {error}
                </Typography>
            )}
            <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>{dict?.signin.email}</FormLabel>
                        <FormControl>
                            <Input placeholder="john@doe.com" {...field} disabled={isLoading} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            {isUsingCredentials ? (
                <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                        <FormItem className="flex-1">
                            <FormLabel>{dict?.signin.password}</FormLabel>
                            <FormControl>
                                <div className="relative">
                                    <Input
                                        type={showPassword ? "text" : "password"}
                                        placeholder={dict?.signin.password}
                                        {...field}
                                        disabled={isLoading}
                                    />
                                    {showPassword ? (
                                        <EyeOffIcon className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer" onClick={() => setShowPassword(false)} />
                                    ) : (
                                        <EyeIcon className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer" onClick={() => setShowPassword(true)} />
                                    )}
                                </div>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            ) : null}
            <div className="flex flex-col gap-4 mt-4">
                <Button type="submit" disabled={isLoading}>
                    {isLoading ? "Loading..." : (isUsingCredentials ? dict?.signin.signIn : dict?.signin.sendMagicLink)}
                </Button>
                <Divider>{dict?.signin.or}</Divider>
                <Typography
                    variant="link"
                    as="button"
                    type="button"
                    className="text-sm"
                    onClick={handleModeSwitch}
                    disabled={isLoading}
                >
                    {isUsingCredentials ? dict?.signin.useMagicLink : dict?.signin.usePassword}
                </Typography>
                <Typography variant="small">
                    {dict?.signin.signUpTitle}{' '}
                    <Typography variant="link" as={Link} href={`/${locale}/signup`}>
                        {dict?.signin.signUp}
                    </Typography>
                </Typography>
            </div>
        </Form>
    );
}