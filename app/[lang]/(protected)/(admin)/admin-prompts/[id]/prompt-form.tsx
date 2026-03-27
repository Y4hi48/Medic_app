"use client";

import React, { useState } from "react";
import { useLanguage } from "@/lib/lang/language-provider";
import { Form, FormControl, FormField, FormItem, FormLabel, useZodForm } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { SubmitHandler } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dictionary } from "@/types/dictionary";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRouter } from "next/navigation";
import Editor from "@monaco-editor/react";
import { useServerConfig } from "@/lib/server-config-provider";

interface PromptFormProps {
    dict: Dictionary;
    prompt?: {
        id: string;
        name: string;
        language: string;
        type: string;
        isActive: boolean;
        format: "JSON" | "HTML";
        versions: {
            content: string;
            isActive: boolean;
        }[];
    };
}

export default function PromptForm({ dict, prompt }: PromptFormProps) {
    const [isLoading, setIsLoading] = useState(false);
    const { locale } = useLanguage();
    const router = useRouter();
    const { serverConfig } = useServerConfig();

    const formSchema = z.object({
        name: z.string().min(1, { message: dict.adminPrompts.form.validation.nameRequired }),
        language: z.string().min(1, { message: dict.adminPrompts.form.validation.languageRequired }),
        type: z.string().min(1, { message: dict.adminPrompts.form.validation.typeRequired }),
        content: z.string().min(1, { message: dict.adminPrompts.form.validation.contentRequired }),
        format: z.enum(['JSON', 'HTML'], { message: dict.adminPrompts.form.validation.formatRequired || 'Format is required' }),
    });

    const form = useZodForm({
        schema: formSchema,
        defaultValues: {
            name: prompt?.name || "",
            language: prompt?.language || "en",
            type: prompt?.type || "patient",
            content: prompt?.versions?.find(v => v.isActive)?.content || "",
            format: prompt?.format || "JSON",
        },
    });

    const languages = [
        { value: "en", label: "English" },
        { value: "fr", label: "Français" },
        { value: "es", label: "Español" },
        { value: "it", label: "Italiano" },
        { value: "pt", label: "Português" }
    ];

    const types = [
        { value: "patient", label: "Patient" },
        { value: "animal", label: "Animal" },
    ];

    const formats = [
        { value: "JSON", label: "JSON" },
        { value: "HTML", label: "HTML" },
    ];

    const onSubmit: SubmitHandler<z.infer<typeof formSchema>> = async (data) => {
        setIsLoading(true);
        try {
            const url = prompt
                ? `/api/admin/prompts/${prompt.id}`
                : "/api/admin/prompts";
            const method = prompt ? "PUT" : "POST";

            const payload = {
                ...data,
                server: serverConfig,
            };

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }

            router.push(`/${locale}/admin-prompts`);
            router.refresh();
        } catch (error) {
            console.error("Submission error:", error);
            alert(dict.adminPrompts.form.messages.error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-4 max-w-6xl mx-auto">
            <Card>
                <CardHeader>
                    <CardTitle>
                        {prompt
                            ? dict.adminPrompts.form.editTitle
                            : dict.adminPrompts.form.newTitle}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Form
                        form={form}
                        onSubmit={async (values) => onSubmit(values)}
                        className="space-y-4"
                    >
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{dict.adminPrompts.form.name}</FormLabel>
                                    <FormControl>
                                        <Input {...field} />
                                    </FormControl>
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="language"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{dict.adminPrompts.form.language}</FormLabel>
                                    <Select
                                        value={field.value}
                                        onValueChange={field.onChange}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={dict.adminPrompts.form.language}>
                                                    {languages.find(lang => lang.value === field.value)?.label || ''}
                                                </SelectValue>
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {languages.map(({ value, label }) => (
                                                <SelectItem key={value} value={value}>
                                                    {label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{dict.adminPrompts.form.type}</FormLabel>
                                    <Select
                                        value={field.value}
                                        onValueChange={field.onChange}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={dict.adminPrompts.form.type}>
                                                    {types.find(t => t.value === field.value)?.label || ''}
                                                </SelectValue>
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {types.map(({ value, label }) => (
                                                <SelectItem key={value} value={value}>
                                                    {label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="format"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{dict.adminPrompts.form.format || 'Format'}</FormLabel>
                                    <Select
                                        value={field.value}
                                        onValueChange={field.onChange}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={dict.adminPrompts.form.format || 'Select format'}>
                                                    {formats.find(f => f.value === field.value)?.label || ''}
                                                </SelectValue>
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {formats.map(({ value, label }) => (
                                                <SelectItem key={value} value={value}>
                                                    {label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="content"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{dict.adminPrompts.form.content}</FormLabel>
                                    <FormControl>
                                        <div className="relative rounded-md border border-input overflow-hidden">
                                            <Editor
                                                height="400px"
                                                defaultLanguage="markdown"
                                                theme="vs-dark"
                                                value={field.value}
                                                onChange={(value) => field.onChange(value)}
                                                options={{
                                                    minimap: { enabled: false },
                                                    fontSize: 14,
                                                    lineNumbers: "on",
                                                    roundedSelection: false,
                                                    scrollBeyondLastLine: false,
                                                    wordWrap: "on",
                                                    automaticLayout: true,
                                                    lineHeight: 21,
                                                    padding: { top: 15 },
                                                }}
                                            />
                                        </div>
                                    </FormControl>
                                </FormItem>
                            )}
                        />
                        <div className="flex justify-end gap-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => router.back()}
                            >
                                {dict.adminPrompts.form.cancel}
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading
                                    ? dict.adminPrompts.form.submitting
                                    : prompt
                                        ? dict.adminPrompts.form.update
                                        : dict.adminPrompts.form.create}
                            </Button>
                        </div>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
} 