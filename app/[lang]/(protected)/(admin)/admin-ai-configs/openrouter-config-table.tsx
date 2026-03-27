"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { MoreHorizontal, Plus, Pencil, Trash2 } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { OpenRouterConfigDialog } from "./openrouter-config-dialog";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Dictionary } from "@/types/dictionary";

interface OpenRouterConfig {
    id: string;
    description: string | null;
    isEnabled: boolean;
    createdAt: string;
    updatedAt: string;
    modelRankings: {
        id: string;
        modelName: string;
        rank: number;
        isActive: boolean;
    }[];
}

interface OpenRouterConfigTableProps {
    data: OpenRouterConfig[];
    dict: Dictionary;
}

export function OpenRouterConfigTable({ data, dict }: OpenRouterConfigTableProps) {
    const router = useRouter();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedConfig, setSelectedConfig] = useState<OpenRouterConfig | null>(null);
    const [isEdit, setIsEdit] = useState(false);
    const [deleteConfig, setDeleteConfig] = useState<OpenRouterConfig | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isToggling, setIsToggling] = useState<string | null>(null);

    const handleEdit = (config: OpenRouterConfig) => {
        setSelectedConfig(config);
        setIsEdit(true);
        setIsDialogOpen(true);
    };

    const handleNew = () => {
        setSelectedConfig(null);
        setIsEdit(false);
        setIsDialogOpen(true);
    };

    const handleToggleEnabled = async (configId: string, currentStatus: boolean) => {
        setIsToggling(configId);
        try {
            const response = await fetch(`/api/admin/openrouter-configs/${configId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ isEnabled: !currentStatus }),
            });

            if (!response.ok) {
                throw new Error(await response.text());
            }

            const statusText = !currentStatus ? dict.adminOpenRouterConfigs.messages.configurationEnabled : dict.adminOpenRouterConfigs.messages.configurationDisabled;
            toast.success(`Configuration ${statusText}`);
            router.refresh();
        } catch (error) {
            console.error("Error toggling OpenRouter config:", error);
            toast.error(dict.adminOpenRouterConfigs.messages.failedToUpdateStatus);
        } finally {
            setIsToggling(null);
        }
    };

    const handleDelete = async () => {
        if (!deleteConfig) return;

        setIsDeleting(true);
        try {
            const response = await fetch(`/api/admin/openrouter-configs/${deleteConfig.id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                throw new Error(await response.text());
            }

            toast.success(dict.adminOpenRouterConfigs.messages.deleteSuccess);
            router.refresh();
        } catch (error) {
            console.error("Error deleting OpenRouter config:", error);
            toast.error(dict.adminOpenRouterConfigs.messages.deleteError);
        } finally {
            setIsDeleting(false);
            setDeleteConfig(null);
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString();
    };

    // Check if we've reached the maximum number of configurations (1)
    const hasMaxConfigs = data.length >= 1;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-end">
                {!hasMaxConfigs && (
                    <Button onClick={handleNew}>
                        <Plus className="mr-2 h-4 w-4" />
                        {dict.adminOpenRouterConfigs.actions.new}
                    </Button>
                )}
            </div>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{dict.adminOpenRouterConfigs.table.description}</TableHead>
                            <TableHead>{dict.adminOpenRouterConfigs.table.isEnabled}</TableHead>
                            <TableHead>{dict.adminOpenRouterConfigs.table.modelCount}</TableHead>
                            <TableHead>{dict.adminOpenRouterConfigs.table.createdAt}</TableHead>
                            <TableHead className="w-[70px]"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8">
                                    {dict.adminOpenRouterConfigs.table.noOpenRouterConfig}
                                </TableCell>
                            </TableRow>
                        ) : (
                            data.map((config) => (
                                <TableRow key={config.id}>
                                    <TableCell>
                                        <div>
                                            <div className="font-medium">
                                                {config.description || dict.adminAIConfigs.messages.noDescription}
                                            </div>
                                            <div className="flex flex-wrap gap-1 mt-2">
                                                {config.modelRankings.slice(0, 3).map((model, index) => (
                                                    <Badge
                                                        key={model.id}
                                                        variant="outline"
                                                        className="text-xs"
                                                    >
                                                        #{index + 1} {model.modelName}
                                                    </Badge>
                                                ))}
                                                {config.modelRankings.length > 3 && (
                                                    <Badge variant="secondary" className="text-xs">
                                                        +{config.modelRankings.length - 3} {dict.adminOpenRouterConfigs.table.moreModels}
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Switch
                                            checked={config.isEnabled}
                                            onCheckedChange={() => handleToggleEnabled(config.id, config.isEnabled)}
                                            disabled={isToggling === config.id}
                                        />
                                    </TableCell>
                                    <TableCell>{config.modelRankings.length}</TableCell>
                                    <TableCell>{formatDate(config.createdAt)}</TableCell>
                                    <TableCell>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleEdit(config)}>
                                                    <Pencil className="mr-2 h-4 w-4" />
                                                    {dict.adminOpenRouterConfigs.actions.edit}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => setDeleteConfig(config)}
                                                    className="text-destructive"
                                                >
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    {dict.adminOpenRouterConfigs.actions.delete}
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <OpenRouterConfigDialog
                isOpen={isDialogOpen}
                onClose={() => setIsDialogOpen(false)}
                config={selectedConfig}
                isEdit={isEdit}
                dict={dict}
            />

            <AlertDialog open={!!deleteConfig} onOpenChange={() => setDeleteConfig(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{dict.adminOpenRouterConfigs.messages.deleteTitle}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {dict.adminOpenRouterConfigs.messages.deleteConfirmation}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>
                            {dict.adminOpenRouterConfigs.messages.cancel}
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {isDeleting ? dict.adminOpenRouterConfigs.messages.deleting : dict.adminOpenRouterConfigs.messages.delete}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
} 