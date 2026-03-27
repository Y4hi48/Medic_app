"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dictionary } from "@/types/dictionary";
import { signIn } from "next-auth/react";
import { useLanguage } from "@/lib/lang/language-provider";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Typography } from "@/components/ui/typography";

const SetPasswordFormSchema = z.object({
    password: z.string().min(8),
    verifyPassword: z.string(),
}).refine((data) => data.password === data.verifyPassword, {
    message: "Passwords don't match",
    path: ["verifyPassword"],
});

type SetPasswordFormValues = z.infer<typeof SetPasswordFormSchema>;

interface SetPasswordFormProps {
    dict: Dictionary;
}

export function SetPasswordForm({ dict }: SetPasswordFormProps) {
    const [showPassword, setShowPassword] = useState(false);
    const [showVerifyPassword, setShowVerifyPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams?.get('token') ?? null;
    const { locale } = useLanguage();

    const form = useForm<SetPasswordFormValues>({
        resolver: zodResolver(SetPasswordFormSchema),
        defaultValues: {
            password: "",
            verifyPassword: "",
        },
    });

    const onSubmit = async (data: SetPasswordFormValues) => {
        try {
            setIsLoading(true);
            setError(null);

            if (!token) {
                setError('Invalid token');
                return;
            }

            const response = await fetch('/api/auth/set-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    token,
                    password: data.password,
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to set password');
            }

            const { email } = await response.json();

            // Sign in the user using credentials provider
            const result = await signIn('credentials', {
                email,
                magicToken: token,
                redirect: false,
            });

            if (result?.error) {
                throw new Error(result.error);
            }

            // Redirect to recent activities
            router.push(`/${locale}/recent-activities`);
        } catch (error) {
            console.error('Error setting password:', error);
            setError(error instanceof Error ? error.message : 'Failed to set password');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Form form={form} onSubmit={onSubmit} className="space-y-4">
            {error && (
                <Typography variant="small" className="text-red-500">
                    {error}
                </Typography>
            )}
            <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>{dict?.setPassword.password}</FormLabel>
                        <FormControl>
                            <div className="relative">
                                <Input type={showPassword ? "text" : "password"} placeholder={dict?.setPassword.password} {...field} disabled={isLoading} />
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
            <FormField
                control={form.control}
                name="verifyPassword"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>{dict?.setPassword.verifyPassword}</FormLabel>
                        <FormControl>
                            <div className="relative">
                                <Input type={showVerifyPassword ? "text" : "password"} placeholder={dict?.setPassword.verifyPassword} {...field} disabled={isLoading} />
                                {showVerifyPassword ? (
                                    <EyeOffIcon className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer" onClick={() => setShowVerifyPassword(false)} />
                                ) : (
                                    <EyeIcon className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer" onClick={() => setShowVerifyPassword(true)} />
                                )}
                            </div>
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <div className="flex flex-col gap-4 mt-4">
                <Button type="submit" disabled={isLoading}>
                    {isLoading ? "Loading..." : dict?.setPassword.submit}
                </Button>
            </div>
        </Form>
    );
} 