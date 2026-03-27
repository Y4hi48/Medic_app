"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { OpenRouterModelAutocomplete } from "@/components/ui/openrouter-model-autocomplete";
import { toast } from "sonner";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { Dictionary } from "@/types/dictionary";

interface ModelRanking {
    modelName: string;
    rank: number;
}

interface OpenRouterConfig {
    id: string;
    description: string | null;
    isEnabled: boolean;
    modelRankings: {
        id: string;
        modelName: string;
        rank: number;
        isActive: boolean;
    }[];
}

interface OpenRouterConfigDialogProps {
    isOpen: boolean;
    onClose: () => void;
    config?: OpenRouterConfig | null;
    isEdit?: boolean;
    dict: Dictionary;
}

export function OpenRouterConfigDialog({
    isOpen,
    onClose,
    config,
    isEdit = false,
    dict,
}: OpenRouterConfigDialogProps) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [apiKeyError, setApiKeyError] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        apiKey: "",
        description: "",
        isEnabled: false,
        modelRankings: [] as ModelRanking[],
    });

    useEffect(() => {
        if (config && isEdit) {
            setFormData({
                apiKey: "", // We don't show the actual key in edit mode
                description: config.description || "",
                isEnabled: config.isEnabled,
                modelRankings: config.modelRankings.map(ranking => ({
                    modelName: ranking.modelName,
                    rank: ranking.rank,
                })).sort((a, b) => a.rank - b.rank),
            });
        } else {
            // Reset form for new config
            setFormData({
                apiKey: "",
                description: "",
                isEnabled: false,
                modelRankings: [{ modelName: "", rank: 1 }],
            });
        }
        // Reset error state when dialog opens/closes
        setApiKeyError(null);
    }, [config, isEdit, isOpen]);

    const handleApiKeyChange = (value: string) => {
        setFormData(prev => ({ ...prev, apiKey: value }));
        // Clear error when user starts typing
        if (apiKeyError) {
            setApiKeyError(null);
        }
    };

    const validateApiKey = async (apiKey: string): Promise<boolean> => {
        try {
            const response = await fetch("https://openrouter.ai/api/v1/auth/key", {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
            });

            if (!response.ok) {
                // Handle different error status codes with user-friendly messages
                switch (response.status) {
                    case 401:
                        setApiKeyError(dict.adminOpenRouterConfigs.form.invalidApiKey);
                        break;
                    case 403:
                        setApiKeyError(dict.adminOpenRouterConfigs.form.apiKeyAccessDenied);
                        break;
                    case 429:
                        setApiKeyError(dict.adminOpenRouterConfigs.form.tooManyRequests);
                        break;
                    default:
                        setApiKeyError(dict.adminOpenRouterConfigs.form.unableToVerifyApiKey);
                        break;
                }
                return false;
            }

            return true;
        } catch (error) {
            console.error("Error validating API key:", error);
            setApiKeyError(dict.adminOpenRouterConfigs.form.failedToValidateApiKey);
            return false;
        }
    };

    const addModelRanking = () => {
        const nextRank = Math.max(...formData.modelRankings.map(m => m.rank), 0) + 1;
        setFormData(prev => ({
            ...prev,
            modelRankings: [...prev.modelRankings, { modelName: "", rank: nextRank }],
        }));
    };

    const removeModelRanking = (index: number) => {
        setFormData(prev => ({
            ...prev,
            modelRankings: prev.modelRankings.filter((_, i) => i !== index),
        }));
    };

    const updateModelRanking = (index: number, field: keyof ModelRanking, value: string | number) => {
        setFormData(prev => ({
            ...prev,
            modelRankings: prev.modelRankings.map((ranking, i) =>
                i === index ? { ...ranking, [field]: value } : ranking
            ),
        }));
    };

    const moveModelRanking = (index: number, direction: 'up' | 'down') => {
        const newRankings = [...formData.modelRankings];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;

        if (targetIndex >= 0 && targetIndex < newRankings.length) {
            // Swap the rankings
            [newRankings[index], newRankings[targetIndex]] = [newRankings[targetIndex], newRankings[index]];

            // Update ranks to match new positions
            newRankings.forEach((ranking, i) => {
                ranking.rank = i + 1;
            });

            setFormData(prev => ({
                ...prev,
                modelRankings: newRankings,
            }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            // Validation
            if (!isEdit && !formData.apiKey) {
                toast.error(dict.adminOpenRouterConfigs.form.apiKeyRequired);
                setIsLoading(false);
                return;
            }

            // Validate API key for new configurations
            if (!isEdit && formData.apiKey) {
                const isValidKey = await validateApiKey(formData.apiKey);
                if (!isValidKey) {
                    setIsLoading(false);
                    return;
                }
            }

            if (formData.modelRankings.length === 0) {
                toast.error(dict.adminOpenRouterConfigs.form.atLeastOneModelRequired);
                setIsLoading(false);
                return;
            }

            // Check for empty model names
            const hasEmptyModels = formData.modelRankings.some(m => !m.modelName.trim());
            if (hasEmptyModels) {
                toast.error(dict.adminOpenRouterConfigs.messages.atLeastOneModel);
                setIsLoading(false);
                return;
            }

            // Check for duplicate model names
            const modelNames = formData.modelRankings.map(m => m.modelName.trim());
            const uniqueModelNames = new Set(modelNames);
            if (modelNames.length !== uniqueModelNames.size) {
                toast.error(dict.adminOpenRouterConfigs.messages.modelRankingError);
                setIsLoading(false);
                return;
            }

            // Build request body differently for create vs edit
            const requestBody: {
                description: string | null;
                modelRankings: ModelRanking[];
                isEnabled?: boolean;
                apiKey?: string;
            } = {
                description: formData.description || null,
                modelRankings: formData.modelRankings.map((ranking, index) => ({
                    modelName: ranking.modelName.trim(),
                    rank: index + 1, // Ensure sequential ranking
                })),
            };

            // Only include API key and isEnabled for create mode
            if (!isEdit) {
                requestBody.apiKey = formData.apiKey;
                requestBody.isEnabled = formData.isEnabled;
            }

            const url = isEdit ? `/api/admin/openrouter-configs/${config?.id}` : "/api/admin/openrouter-configs";
            const method = isEdit ? "PUT" : "POST";

            const response = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(requestBody),
            });

            if (!response.ok) {
                throw new Error(await response.text());
            }

            toast.success(
                isEdit
                    ? dict.adminOpenRouterConfigs.messages.updateSuccess
                    : dict.adminOpenRouterConfigs.messages.createSuccess
            );

            // Close dialog and refresh page
            onClose();
            router.refresh();
        } catch (error) {
            console.error("Error saving OpenRouter config:", error);
            toast.error(dict.adminOpenRouterConfigs.form.failedToSave);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {isEdit ? dict.adminOpenRouterConfigs.actions.edit : dict.adminOpenRouterConfigs.actions.new}
                    </DialogTitle>
                    <DialogDescription>
                        {dict.adminOpenRouterConfigs.page.description}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">
                        {/* API Key - Only show in create mode */}
                        {!isEdit && (
                            <div className="space-y-2">
                                <Label htmlFor="apiKey">
                                    {dict.adminOpenRouterConfigs.form.apiKey} <span className="text-red-500">*</span>
                                </Label>
                                <div className="flex gap-2">
                                    <div className="flex-1 relative">
                                        <Input
                                            id="apiKey"
                                            type="password"
                                            value={formData.apiKey}
                                            onChange={(e) =>
                                                handleApiKeyChange(e.target.value)
                                            }
                                            placeholder={dict.adminOpenRouterConfigs.form.apiKeyPlaceholder}
                                            disabled={isLoading}
                                            required
                                            className={apiKeyError ? "border-red-500" : ""}
                                        />
                                    </div>
                                </div>
                                {apiKeyError && (
                                    <p className="text-sm text-red-600">
                                        {apiKeyError}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Description */}
                        <div className="space-y-2">
                            <Label htmlFor="description">{dict.adminOpenRouterConfigs.form.description}</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData(prev => ({ ...prev, description: e.target.value }))
                                }
                                placeholder={dict.adminOpenRouterConfigs.form.descriptionPlaceholder}
                                disabled={isLoading}
                            />
                        </div>

                        {/* Enable OpenRouter - Only show in create mode */}
                        {!isEdit && (
                            <>
                                <div className="flex items-center space-x-2">
                                    <Switch
                                        id="isEnabled"
                                        checked={formData.isEnabled}
                                        onCheckedChange={(checked) =>
                                            setFormData(prev => ({ ...prev, isEnabled: checked }))
                                        }
                                        disabled={isLoading}
                                    />
                                    <Label htmlFor="isEnabled">{dict.adminOpenRouterConfigs.form.isEnabled}</Label>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {dict.adminOpenRouterConfigs.messages.enabledInfo}
                                </p>
                            </>
                        )}

                        {/* Model Rankings */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <Label>{dict.adminOpenRouterConfigs.modelRankings.title}</Label>
                                    <p className="text-sm text-muted-foreground">
                                        {dict.adminOpenRouterConfigs.modelRankings.description}
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={addModelRanking}
                                    disabled={isLoading}
                                >
                                    <Plus className="mr-2 h-4 w-4" />
                                    {dict.adminOpenRouterConfigs.modelRankings.addModel}
                                </Button>
                            </div>

                            <div className="space-y-3">
                                {formData.modelRankings.map((ranking, index) => (
                                    <div key={index} className="flex items-center gap-2 p-3 border rounded-lg">
                                        <div className="flex-1">
                                            <OpenRouterModelAutocomplete
                                                value={ranking.modelName}
                                                onChange={(value) =>
                                                    updateModelRanking(index, "modelName", value)
                                                }
                                                placeholder={dict.adminOpenRouterConfigs.form.modelNamePlaceholder}
                                                disabled={isLoading}
                                            />
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <span className="text-sm text-muted-foreground">
                                                #{index + 1}
                                            </span>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => moveModelRanking(index, 'up')}
                                                disabled={isLoading || index === 0}
                                            >
                                                <ArrowUp className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => moveModelRanking(index, 'down')}
                                                disabled={isLoading || index === formData.modelRankings.length - 1}
                                            >
                                                <ArrowDown className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeModelRanking(index)}
                                                disabled={isLoading || formData.modelRankings.length === 1}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={isLoading}
                        >
                            {dict.adminOpenRouterConfigs.messages.cancel}
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading
                                ? isEdit
                                    ? dict.adminAIConfigs.form.updating
                                    : dict.adminAIConfigs.form.creating
                                : isEdit
                                    ? dict.adminOpenRouterConfigs.actions.edit
                                    : dict.adminOpenRouterConfigs.actions.new}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
} 