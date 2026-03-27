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

interface TemplateFormProps {
    dict: Dictionary;
    template?: {
        id: string;
        name: string;
        language: string;
        category: string;
        type: "HTML" | "CSS";
        isActive: boolean;
        versions: {
            content: string;
            isActive: boolean;
        }[];
    };
}

export default function TemplateForm({ template }: TemplateFormProps) {
    const [isLoading, setIsLoading] = useState(false);
    const { locale } = useLanguage();
    const router = useRouter();
    const { serverConfig } = useServerConfig();

    const formSchema = z.object({
        name: z.string().min(1, { message: "Template name is required" }),
        language: z.string().min(1, { message: "Language is required" }),
        category: z.string().min(1, { message: "Category is required" }),
        type: z.enum(['HTML', 'CSS'], { message: "Type is required" }),
        content: z.string().min(1, { message: "Content is required" }),
    });

    const form = useZodForm({
        schema: formSchema,
        defaultValues: {
            name: template?.name || "",
            language: template?.language || (template?.type === "CSS" ? "all" : "en"),
            category: template?.category || "patient",
            type: template?.type || "HTML",
            content: template?.versions?.find(v => v.isActive)?.content || "",
        },
    });

    const languages = [
        { value: "en", label: "English" },
        { value: "fr", label: "Français" },
        { value: "es", label: "Español" },
        { value: "it", label: "Italiano" },
        { value: "pt", label: "Português" }
    ];

    const categories = [
        { value: "patient", label: "Patient" },
        { value: "animal", label: "Animal" },
    ];

    const types = [
        { value: "HTML", label: "HTML Template" },
        { value: "CSS", label: "CSS Stylesheet" },
    ];

    const onSubmit: SubmitHandler<z.infer<typeof formSchema>> = async (data) => {
        setIsLoading(true);
        try {
            // For CSS templates, always set language to "all"
            if (data.type === "CSS") {
                data.language = "all";
            }

            const url = template
                ? `/api/admin/templates/${template.id}`
                : "/api/admin/templates";
            const method = template ? "PUT" : "POST";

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

            router.push(`/${locale}/admin-templates`);
            router.refresh();
        } catch (error) {
            console.error("Submission error:", error);
            alert("Failed to save template. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const watchedType = form.watch("type");

    // Auto-set language to "all" when CSS is selected
    React.useEffect(() => {
        if (watchedType === "CSS") {
            form.setValue("language", "all");
        } else if (form.getValues("language") === "all" && watchedType === "HTML") {
            form.setValue("language", "en");
        }
    }, [watchedType, form]);

    const getEditorLanguage = () => {
        switch (watchedType) {
            case "HTML":
                return "html";
            case "CSS":
                return "css";
            default:
                return "html";
        }
    };

    const getEditorTheme = () => "vs-dark";

    return (
        <div className="space-y-4 max-w-6xl mx-auto">
            <Card>
                <CardHeader>
                    <CardTitle>
                        {template
                            ? "Edit Template"
                            : "Create New Template"}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Form
                        form={form}
                        onSubmit={async (values) => onSubmit(values)}
                        className="space-y-4"
                    >
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Template Name</FormLabel>
                                        <FormControl>
                                            <Input {...field} placeholder="e.g., Patient Report Template" />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Template Type</FormLabel>
                                        <Select
                                            value={field.value}
                                            onValueChange={field.onChange}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select template type">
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
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {watchedType !== "CSS" && (
                                <FormField
                                    control={form.control}
                                    name="language"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Language</FormLabel>
                                            <Select
                                                value={field.value}
                                                onValueChange={field.onChange}
                                            >
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select language">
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
                            )}
                            {watchedType === "CSS" && (
                                <FormItem>
                                    <FormLabel>Language</FormLabel>
                                    <div className="flex items-center h-10 px-3 py-2 text-sm border border-input bg-muted rounded-md">
                                        Global (applies to all languages)
                                    </div>
                                </FormItem>
                            )}
                            <FormField
                                control={form.control}
                                name="category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Category</FormLabel>
                                        <Select
                                            value={field.value}
                                            onValueChange={field.onChange}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select category">
                                                        {categories.find(c => c.value === field.value)?.label || ''}
                                                    </SelectValue>
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {categories.map(({ value, label }) => (
                                                    <SelectItem key={value} value={value}>
                                                        {label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="content"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Template Content</FormLabel>
                                    <FormControl>
                                        <div className="relative rounded-md border border-input overflow-hidden">
                                            <Editor
                                                height="500px"
                                                language={getEditorLanguage()}
                                                theme={getEditorTheme()}
                                                value={field.value}
                                                onChange={(value) => field.onChange(value || "")}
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
                                                    formatOnPaste: true,
                                                    formatOnType: true,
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
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading
                                    ? "Saving..."
                                    : template
                                        ? "Update Template"
                                        : "Create Template"}
                            </Button>
                        </div>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
} 