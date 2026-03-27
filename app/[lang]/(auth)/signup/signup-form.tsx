"use client"

import { useState, useEffect } from 'react';
import { useLanguage } from '@/lib/lang/language-provider';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Typography } from '@/components/ui/typography';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { Dictionary } from '@/types/dictionary';

const SignUpSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email address"),
});

interface SignUpFormProps {
    dict: Dictionary;
    initialEmail?: string;
    initialName?: string;
}

export default function SignUpForm({ dict, initialEmail = '', initialName = '' }: SignUpFormProps) {
    const { locale } = useLanguage();
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);

    const form = useForm({
        resolver: zodResolver(SignUpSchema),
        defaultValues: {
            name: initialName,
            email: initialEmail,
        },
    });

    // Debug log
    useEffect(() => {
        console.log('🔍 SignUpForm initialized with:', { initialEmail, initialName });
        if (initialEmail) {
            console.log('✅ Setting email from props:', initialEmail);
            form.setValue('email', initialEmail);
        }
        if (initialName) {
            console.log('✅ Setting name from props:', initialName);
            form.setValue('name', initialName);
        }
    }, [initialEmail, initialName, form]);

    const onSubmit = async (data: z.infer<typeof SignUpSchema>) => {
        try {
            setError(null);
            setIsSubmitting(true);
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: data.name,
                    email: data.email,
                    locale,
                }),
            });

            const responseData = await response.json();

            if (!response.ok) {
                setError(responseData.error || 'An error occurred');
                setIsSubmitting(false);
                return;
            }

            setSuccess(true);
        } catch (error) {
            console.error('Signup error:', error);
            setIsSubmitting(false);
            setError('An error occurred');
        }
    };

    if (success) {
        return (
            <div className="text-center">
                <Typography variant="h2" className="mb-4">
                    {dict.signup.title}
                </Typography>
                <Typography className="mb-6">
                    {dict.signup.successMessage}
                </Typography>
                <Button asChild>
                    <Link href={`/${locale}/signin`}>
                        {dict.signup.signin}
                    </Link>
                </Button>
            </div>
        );
    }

    return (
        <Form
            form={form}
            onSubmit={async (values) => {
                return onSubmit(values);
            }}
            className="max-w-lg space-y-4"
        >
            {error && (
                <Typography variant="small" className="text-red-500">
                    {error}
                </Typography>
            )}
            <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>{dict?.signup.name}</FormLabel>
                        <FormControl>
                            <Input placeholder="John Doe" {...field} />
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
                        <FormLabel>{dict?.signup.email}</FormLabel>
                        <FormControl>
                            <Input placeholder="john@doe.com" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <div className="flex flex-col gap-4 mt-4">
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? dict?.form.loading : dict?.signup.submit}
                </Button>
                <Typography variant="small">
                    {dict?.signup.signinTitle}{' '}
                    <Typography variant="link" as={Link} href={`/${locale}/signin`}>
                        {dict?.signup.signin}
                    </Typography>
                </Typography>
            </div>
        </Form>
    );
}