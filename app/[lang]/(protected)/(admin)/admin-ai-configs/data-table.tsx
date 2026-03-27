"use client";

import { useState } from "react";
import {
    ColumnDef,
    ColumnFiltersState,
    SortingState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/lang/language-provider";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { ArrowUpDown, Edit, Trash2, Plus } from "lucide-react";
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
import AIConfigDialog from "./ai-config-dialog";
import { Dictionary } from "@/types/dictionary";

interface AIProviderConfig {
    id: string;
    providerName: string;
    modelName: string;
    apiKeyEncrypted: string;
    description: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

interface DataTableProps {
    data: AIProviderConfig[];
    pageCount: number;
    initialPage?: number;
    searchValue?: string;
    dict: Dictionary;
    totalItems: number;
}

export function DataTable({
    data,
    pageCount,
    initialPage = 1,
    searchValue = "",
    dict,
    totalItems,
}: DataTableProps) {
    const router = useRouter();
    const { locale } = useLanguage();
    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [currentPage, setCurrentPage] = useState(initialPage);
    const [configToDelete, setConfigToDelete] = useState<string | null>(null);

    // Dialog states
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [selectedConfig, setSelectedConfig] = useState<AIProviderConfig | null>(null);

    const columns: ColumnDef<AIProviderConfig>[] = [
        {
            accessorKey: "providerName",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="w-full flex justify-start"
                    >
                        {dict.adminAIConfigs.table.providerName}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                );
            },
        },
        {
            accessorKey: "modelName",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="w-full flex justify-start"
                    >
                        {dict.adminAIConfigs.table.modelName}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                );
            },
        },
        {
            accessorKey: "isActive",
            header: dict.adminAIConfigs.table.isActive,
            cell: ({ row }) => {
                const config = row.original;
                return (
                    <Switch
                        checked={config.isActive}
                        onCheckedChange={async () => {
                            try {
                                const response = await fetch(`/api/admin/ai-configs/${config.id}/toggle`, {
                                    method: "POST",
                                });
                                if (!response.ok) throw new Error();
                                toast.success(dict.adminAIConfigs.messages.toggleSuccess);
                                router.refresh();
                            } catch {
                                toast.error(dict.adminAIConfigs.messages.toggleError);
                            }
                        }}
                    />
                );
            },
        },
        {
            accessorKey: "createdAt",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="w-full flex justify-start"
                    >
                        {dict.adminAIConfigs.table.createdAt}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                );
            },
            cell: ({ row }) => {
                // Format date consistently to avoid hydration errors
                const date = new Date(row.original.createdAt);
                return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
            },
        },
        {
            accessorKey: "description",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="w-full flex justify-start"
                    >
                        {dict.adminAIConfigs.table.description}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                );
            },
            cell: ({ row }) => {
                return row.original.description || "-";
            },
        },
        {
            id: "actions",
            header: "",
            cell: ({ row }) => {
                const config = row.original;
                return (
                    <div className="flex items-center space-x-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            title={dict.adminAIConfigs.actions.edit}
                            onClick={() => {
                                setSelectedConfig(config);
                                setIsEditDialogOpen(true);
                            }}
                        >
                            <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            title={dict.adminAIConfigs.actions.delete}
                            onClick={() => setConfigToDelete(config.id)}
                        >
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                    </div>
                );
            },
        },
    ];

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        onSortingChange: setSorting,
        getSortedRowModel: getSortedRowModel(),
        onColumnFiltersChange: setColumnFilters,
        getFilteredRowModel: getFilteredRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        state: {
            sorting,
            columnFilters,
        },
        pageCount: pageCount,
        initialState: {
            sorting: [
                { id: "providerName", desc: false },
                { id: "modelName", desc: false }
            ]
        }
    });

    const handleDeleteConfig = async () => {
        if (!configToDelete) return;

        try {
            const response = await fetch(`/api/admin/ai-configs/${configToDelete}`, {
                method: "DELETE",
            });

            if (!response.ok) throw new Error();

            toast.success(dict.adminAIConfigs.messages.deleteSuccess);
            router.refresh();
        } catch {
            toast.error(dict.adminAIConfigs.messages.deleteError);
        } finally {
            setConfigToDelete(null);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between py-4">
                <Input
                    placeholder={dict.adminAIConfigs.table.search}
                    value={searchValue ?? ""}
                    onChange={(event) => {
                        const params = new URLSearchParams(window.location.search);
                        if (event.target.value) {
                            params.set("search", event.target.value);
                        } else {
                            params.delete("search");
                        }
                        params.delete("page");
                        router.push(`/${locale}/admin-ai-configs?${params.toString()}`);
                    }}
                    className="max-w-sm"
                />
                <Button onClick={() => setIsAddDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    {dict.adminAIConfigs.actions.new}
                </Button>
            </div>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead key={header.id}>
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                    header.column.columnDef.header,
                                                    header.getContext()
                                                )}
                                        </TableHead>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={row.getIsSelected() && "selected"}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext()
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="h-24 text-center"
                                >
                                    {dict.adminAIConfigs.table.noResults}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <div className="flex items-center justify-between space-x-2 py-4">
                <div className="text-sm text-muted-foreground">
                    {dict.adminAIConfigs.table.totalItems.replace(
                        "{count}",
                        totalItems.toString()
                    )}
                </div>
                <div className="space-x-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            const params = new URLSearchParams(window.location.search);
                            params.set("page", (currentPage - 1).toString());
                            setCurrentPage(currentPage - 1);
                            router.push(`/${locale}/admin-ai-configs?${params.toString()}`);
                        }}
                        disabled={currentPage === 1}
                    >
                        {dict.adminAIConfigs.table.previous}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            const params = new URLSearchParams(window.location.search);
                            params.set("page", (currentPage + 1).toString());
                            setCurrentPage(currentPage + 1);
                            router.push(`/${locale}/admin-ai-configs?${params.toString()}`);
                        }}
                        disabled={currentPage === pageCount}
                    >
                        {dict.adminAIConfigs.table.next}
                    </Button>
                </div>
            </div>

            {/* Delete confirmation dialog */}
            <AlertDialog open={!!configToDelete} onOpenChange={(open) => !open && setConfigToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{dict.adminAIConfigs.messages.deleteTitle}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {dict.adminAIConfigs.messages.deleteConfirmation}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{dict.adminAIConfigs.messages.cancel}</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteConfig}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {dict.adminAIConfigs.messages.delete}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Add dialog */}
            <AIConfigDialog
                isOpen={isAddDialogOpen}
                onClose={() => setIsAddDialogOpen(false)}
                dict={dict}
            />

            {/* Edit dialog */}
            {selectedConfig && (
                <AIConfigDialog
                    isOpen={isEditDialogOpen}
                    onClose={() => {
                        setIsEditDialogOpen(false);
                        setSelectedConfig(null);
                    }}
                    config={{
                        id: selectedConfig.id,
                        providerName: selectedConfig.providerName,
                        modelName: selectedConfig.modelName,
                        description: selectedConfig.description,
                        isActive: selectedConfig.isActive
                    }}
                    isEdit={true}
                    dict={dict}
                />
            )}
        </div>
    );
} 