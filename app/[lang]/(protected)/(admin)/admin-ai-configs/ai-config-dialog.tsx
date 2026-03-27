"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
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

interface AIConfigDialogProps {
    isOpen: boolean;
    onClose: () => void;
    config?: {
        id: string;
        providerName: string;
        modelName: string;
        description: string | null;
        isActive: boolean;
    };
    isEdit?: boolean;
    dict: Dictionary;
}

export default function AIConfigDialog({
    isOpen,
    onClose,
    config,
    isEdit = false,
    dict,
}: AIConfigDialogProps) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        providerName: "",
        modelName: "",
        apiKey: "",
        description: "",
        isActive: false,
    });

    useEffect(() => {
        if (config && isEdit) {
            setFormData({
                providerName: config.providerName,
                modelName: config.modelName,
                apiKey: "", // We don't show the actual key in edit mode
                description: config.description || "",
                isActive: config.isActive,
            });
        } else {
            // Reset form for new config
            setFormData({
                providerName: "",
                modelName: "",
                apiKey: "",
                description: "",
                isActive: false,
            });
        }
    }, [config, isEdit, isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            if (isEdit) {
                // In edit mode, we only update the description
                const response = await fetch(`/api/admin/ai-configs/${config?.id}`, {
                    method: "PATCH", // Using PATCH for partial updates
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        description: formData.description || null,
                    }),
                });

                if (!response.ok) {
                    throw new Error(await response.text());
                }

                toast.success(dict.adminAIConfigs.messages.updateSuccess);
            } else {
                // Create mode - require all fields
                if (!formData.providerName || !formData.modelName || !formData.apiKey) {
                    toast.error("All fields are required except description");
                    setIsLoading(false);
                    return;
                }

                const response = await fetch("/api/admin/ai-configs", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        providerName: formData.providerName,
                        modelName: formData.modelName,
                        apiKey: formData.apiKey,
                        description: formData.description || null,
                        isActive: formData.isActive,
                    }),
                });

                if (!response.ok) {
                    throw new Error(await response.text());
                }

                toast.success(dict.adminAIConfigs.messages.createSuccess);
            }

            // Close dialog and refresh page
            onClose();
            router.refresh();
        } catch (error) {
            console.error("Error:", error);
            toast.error(
                isEdit
                    ? dict.adminAIConfigs.messages.updateError
                    : dict.adminAIConfigs.messages.createError
            );
        } finally {
            setIsLoading(false);
        }
    };

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSwitchChange = (checked: boolean) => {
        setFormData((prev) => ({ ...prev, isActive: checked }));
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>
                        {isEdit
                            ? dict.adminAIConfigs.actions.edit
                            : dict.adminAIConfigs.actions.new}
                    </DialogTitle>
                    <DialogDescription>
                        {dict.adminAIConfigs.page.description}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="providerName">
                                {dict.adminAIConfigs.table.providerName}
                            </Label>
                            <Input
                                id="providerName"
                                name="providerName"
                                placeholder="e.g. Anthropic, OpenAI"
                                value={formData.providerName}
                                onChange={handleChange}
                                required
                                disabled={isEdit} // Disable in edit mode
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="modelName">
                                {dict.adminAIConfigs.table.modelName}
                            </Label>
                            <Input
                                id="modelName"
                                name="modelName"
                                placeholder="e.g. claude-3-opus-20240229"
                                value={formData.modelName}
                                onChange={handleChange}
                                required
                                disabled={isEdit} // Disable in edit mode
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">
                                {dict.adminAIConfigs.table.description}
                            </Label>
                            <Textarea
                                id="description"
                                name="description"
                                placeholder={dict.adminAIConfigs.form.descriptionPlaceholder}
                                value={formData.description}
                                onChange={handleChange}
                                rows={3}
                            />
                        </div>

                        {!isEdit && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="apiKey">{dict.adminAIConfigs.form.apiKeyLabel}</Label>
                                    <Input
                                        id="apiKey"
                                        name="apiKey"
                                        type="password"
                                        placeholder={dict.adminAIConfigs.form.apiKeyPlaceholder}
                                        value={formData.apiKey}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="flex items-center space-x-2">
                                    <Switch
                                        id="isActive"
                                        checked={formData.isActive}
                                        onCheckedChange={handleSwitchChange}
                                    />
                                    <Label htmlFor="isActive">
                                        {dict.adminAIConfigs.table.isActive}
                                    </Label>
                                </div>
                            </>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={isLoading}
                        >
                            {dict.adminAIConfigs.messages.cancel}
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading
                                ? isEdit
                                    ? dict.adminAIConfigs.form.updating
                                    : dict.adminAIConfigs.form.creating
                                : isEdit
                                    ? dict.adminAIConfigs.actions.edit
                                    : dict.adminAIConfigs.actions.new}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
} 