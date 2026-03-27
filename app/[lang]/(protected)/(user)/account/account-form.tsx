"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession, signOut, signIn } from "next-auth/react";
import { EyeIcon, EyeOffIcon, Save } from "lucide-react";
import React from "react";
import { Dictionary } from "@/types/dictionary";

function createProfileFormSchema(dict: Dictionary) {
    return z.object({
        name: z.string().min(1, dict.account.validation.nameRequired),
        email: z.string().email(dict.account.validation.invalidEmail),
    });
}

function createPasswordFormSchema(dict: Dictionary) {
    return z.object({
        currentPassword: z.string().min(1, dict.account.validation.currentPasswordRequired),
        newPassword: z.string().min(8, dict.account.validation.newPasswordRequired),
        confirmPassword: z.string().min(1, dict.account.validation.confirmPasswordRequired),
    }).refine((data) => data.newPassword === data.confirmPassword, {
        message: dict.account.validation.passwordsDontMatch,
        path: ["confirmPassword"],
    });
}

type ProfileFormValues = z.infer<ReturnType<typeof createProfileFormSchema>>;
type PasswordFormValues = z.infer<ReturnType<typeof createPasswordFormSchema>>;

function ProfileForm({
    onHasChanges,
    formRef,
    dict
}: {
    onHasChanges: (hasChanges: boolean) => void;
    formRef: React.MutableRefObject<(() => Promise<void>) | null>;
    dict: Dictionary;
}) {
    const { data: session, status } = useSession();
    const [isLoading, setIsLoading] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    const form = useForm<ProfileFormValues>({
        resolver: zodResolver(createProfileFormSchema(dict)),
        defaultValues: {
            name: "",
            email: "",
        },
    });

    // Initialize form when session loads
    React.useEffect(() => {
        if (status === "authenticated" && session?.user) {
            form.setValue("name", session.user.name || "", { shouldDirty: false });
            form.setValue("email", session.user.email || "", { shouldDirty: false });
        }
    }, [status, session?.user, form]);

    // Watch form values for changes
    React.useEffect(() => {
        const subscription = form.watch(() => {
            const formValues = form.getValues();
            const hasFormChanges =
                formValues.name !== (session?.user?.name || "") ||
                formValues.email !== (session?.user?.email || "");
            setHasChanges(hasFormChanges);
            onHasChanges(hasFormChanges);
        });
        return () => subscription.unsubscribe();
    }, [form, session?.user?.name, session?.user?.email, onHasChanges]);

    const onSubmit = async (data: ProfileFormValues) => {
        try {
            setIsLoading(true);

            const response = await fetch("/api/user/update", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    name: data.name,
                    email: data.email,
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || dict.account.messages.profileError);
            }

            // Sign out and back in to get a fresh session
            await signOut({ redirect: false });
            await signIn('credentials', {
                email: data.email,
                magicToken: 'true',
                redirect: false,
            });

            setHasChanges(false);
            onHasChanges(false);
            toast.success(dict.account.messages.profileSuccess);

            // No need to reload - React will handle the updates automatically
        } catch (error) {
            console.error("Error updating profile:", error);
            toast.error(error instanceof Error ? error.message : dict.account.messages.profileError);
        } finally {
            setIsLoading(false);
        }
    };

    formRef.current = async () => {
        const values = form.getValues();
        await onSubmit(values);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{dict.account.profile.title}</CardTitle>
                <CardDescription>
                    {dict.account.profile.description}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Form
                    form={form}
                    onSubmit={async (values) => {
                        return onSubmit(values);
                    }}
                >
                    <div className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{dict.account.profile.name}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={dict.account.profile.namePlaceholder} {...field} disabled={isLoading} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{dict.account.profile.email}</FormLabel>
                                    <FormControl>
                                        <Input type="email" placeholder={dict.account.profile.emailPlaceholder} {...field} disabled={isLoading} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        {hasChanges && (
                            <div className="flex justify-end">
                                <Button type="submit" disabled={isLoading}>
                                    <Save className="w-4 h-4 mr-2" />
                                    {isLoading ? dict.account.profile.saving : dict.account.profile.saveChanges}
                                </Button>
                            </div>
                        )}
                    </div>
                </Form>
            </CardContent>
        </Card>
    );
}

function PasswordForm({
    onHasChanges,
    formRef,
    dict
}: {
    onHasChanges: (hasChanges: boolean) => void;
    formRef: React.MutableRefObject<(() => Promise<void>) | null>;
    dict: Dictionary;
}) {
    const [isLoading, setIsLoading] = useState(false);
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    const form = useForm<PasswordFormValues>({
        resolver: zodResolver(createPasswordFormSchema(dict)),
        defaultValues: {
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
        },
    });

    // Watch form values for changes
    React.useEffect(() => {
        const subscription = form.watch(() => {
            const formValues = form.getValues();
            const hasFormChanges = Object.values(formValues).some(Boolean);
            setHasChanges(hasFormChanges);
            onHasChanges(hasFormChanges);
        });
        return () => subscription.unsubscribe();
    }, [form, onHasChanges]);

    const onSubmit = async (data: PasswordFormValues) => {
        try {
            // Validate form before submitting
            const isValid = await form.trigger();
            if (!isValid) {
                return;
            }

            setIsLoading(true);

            const response = await fetch("/api/user/update-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(data),
            });

            if (!response.ok) {
                const contentType = response.headers.get("content-type");
                let errorMessage: string;
                if (contentType?.includes("application/json")) {
                    const error = await response.json();
                    errorMessage = error.message;
                } else {
                    const text = await response.text();
                    errorMessage = text;
                }

                // Set server error on the currentPassword field if it's incorrect
                if (errorMessage === 'Current password is incorrect') {
                    form.setError('currentPassword', {
                        type: 'server',
                        message: dict.account.password.errors.incorrectPassword
                    });
                    return;
                }

                throw new Error(errorMessage || dict.account.messages.passwordError);
            }

            // Reset form
            form.reset();
            setHasChanges(false);
            onHasChanges(false);
            toast.success(dict.account.messages.passwordSuccess);
        } catch (error) {
            console.error("Error updating password:", error);
            toast.error(error instanceof Error ? error.message : dict.account.messages.passwordError);
        } finally {
            setIsLoading(false);
        }
    };

    formRef.current = async () => {
        const values = form.getValues();
        await onSubmit(values);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{dict.account.password.title}</CardTitle>
                <CardDescription>
                    {dict.account.password.description}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Form
                    form={form}
                    onSubmit={async (values) => {
                        return onSubmit(values);
                    }}
                >
                    <div className="space-y-4">
                        <FormField
                            control={form.control}
                            name="currentPassword"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{dict.account.password.currentPassword}</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Input
                                                type={showCurrentPassword ? "text" : "password"}
                                                placeholder={dict.account.password.passwordPlaceholder}
                                                {...field}
                                                disabled={isLoading}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2"
                                            >
                                                {showCurrentPassword ? (
                                                    <EyeOffIcon className="h-4 w-4 text-gray-500" />
                                                ) : (
                                                    <EyeIcon className="h-4 w-4 text-gray-500" />
                                                )}
                                            </button>
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="newPassword"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{dict.account.password.newPassword}</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Input
                                                type={showNewPassword ? "text" : "password"}
                                                placeholder={dict.account.password.passwordPlaceholder}
                                                {...field}
                                                disabled={isLoading}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowNewPassword(!showNewPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2"
                                            >
                                                {showNewPassword ? (
                                                    <EyeOffIcon className="h-4 w-4 text-gray-500" />
                                                ) : (
                                                    <EyeIcon className="h-4 w-4 text-gray-500" />
                                                )}
                                            </button>
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="confirmPassword"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{dict.account.password.confirmPassword}</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Input
                                                type={showConfirmPassword ? "text" : "password"}
                                                placeholder={dict.account.password.passwordPlaceholder}
                                                {...field}
                                                disabled={isLoading}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2"
                                            >
                                                {showConfirmPassword ? (
                                                    <EyeOffIcon className="h-4 w-4 text-gray-500" />
                                                ) : (
                                                    <EyeIcon className="h-4 w-4 text-gray-500" />
                                                )}
                                            </button>
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        {hasChanges && (
                            <div className="flex justify-end">
                                <Button type="submit" disabled={isLoading}>
                                    <Save className="w-4 h-4 mr-2" />
                                    {isLoading ? dict.account.password.saving : dict.account.password.saveChanges}
                                </Button>
                            </div>
                        )}
                    </div>
                </Form>
            </CardContent>
        </Card>
    );
}

export function AccountForm({ dict }: { dict: Dictionary }) {
    return (
        <div className="space-y-6">
            <ProfileForm
                onHasChanges={() => { }}
                formRef={React.useRef(null)}
                dict={dict}
            />
            <PasswordForm
                onHasChanges={() => { }}
                formRef={React.useRef(null)}
                dict={dict}
            />
        </div>
    );
}