"use client";

import * as React from "react";
import {
    ColumnFiltersState,
    SortingState,
    VisibilityState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getSortedRowModel,
    useReactTable,
    Column,
    Row,
} from "@tanstack/react-table";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    MoreHorizontal,
    Copy,
    Trash2,
    History,
    Edit,
    ArrowUpDown,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Dictionary } from "@/types/dictionary";
import Link from "next/link";
import { useLanguage } from "@/lib/lang/language-provider";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog";

interface Prompt {
    id: string;
    name: string;
    language: string;
    type: string;
    isActive: boolean;
    format: string;
    createdAt: Date;
    updatedAt: Date;
    versions: {
        id: string;
        content: string;
        createdAt: Date;
        isActive: boolean;
        user: {
            name: string | null;
            email: string;
        };
    }[];
}

interface DataTableProps {
    data: Prompt[];
    pageCount: number;
    initialPage: number;
    searchValue?: string;
    typeFilter?: string;
    dict: Dictionary;
    totalItems: number;
}

interface ColumnProps {
    column: Column<Prompt>;
}

interface CellProps {
    row: Row<Prompt>;
}

const formatDate = (date: Date) => {
    const d = new Date(date);
    // Convert UTC to local time and add 1 hour to compensate for GMT+1
    const localDate = new Date(d.getTime() + (d.getTimezoneOffset() * 60000) + (60 * 60 * 1000));
    const day = String(localDate.getDate()).padStart(2, '0');
    const month = String(localDate.getMonth() + 1).padStart(2, '0');
    const year = localDate.getFullYear();
    const hours = String(localDate.getHours()).padStart(2, '0');
    const minutes = String(localDate.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
};

export function DataTable({
    data,
    pageCount,
    initialPage,
    searchValue,
    typeFilter,
    dict,
    totalItems,
}: DataTableProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { locale } = useLanguage();

    const [sorting, setSorting] = React.useState<SortingState>([]);
    const [globalFilter, setGlobalFilter] = React.useState(searchValue || "");
    const [isSearching, setIsSearching] = React.useState(false);
    const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = React.useState({});
    const [previewPrompt, setPreviewPrompt] = React.useState<Prompt | null>(null);
    const [previewOpen, setPreviewOpen] = React.useState(false);

    // Initialize search state from URL
    React.useEffect(() => {
        if (searchValue !== undefined) {
            setGlobalFilter(searchValue);
        }
    }, [searchValue]);

    // Handle search with debounce
    React.useEffect(() => {
        // Don't trigger search if the input is empty and there's no previous search
        if (!globalFilter && !searchParams?.get('search')) {
            setIsSearching(false);
            return;
        }

        setIsSearching(true);
        const handler = setTimeout(() => {
            const newParams = new URLSearchParams(searchParams?.toString());

            if (globalFilter) {
                newParams.set('search', globalFilter);
                newParams.set('page', '1'); // Reset to first page on search
            } else {
                newParams.delete('search');
            }

            const queryString = newParams.toString();
            const url = `${pathname}${queryString ? `?${queryString}` : ''}`;

            // Use router.replace instead of push to avoid adding to history
            router.replace(url, { scroll: false });
            setIsSearching(false);
        }, 500); // 500ms debounce time

        return () => {
            clearTimeout(handler);
        };
    }, [globalFilter, pathname, router, searchParams]);

    const columns = React.useMemo(
        () => [
            {
                accessorKey: "name",
                header: ({ column }: ColumnProps) => {
                    return (
                        <Button
                            variant="ghost"
                            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                            className="w-full flex justify-start"
                        >
                            {dict.adminPrompts.table.name}
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    );
                },
                cell: ({ row }: CellProps) => {
                    const prompt = row.original;
                    return (
                        <Button
                            variant="ghost"
                            className="pl-4 text-left hover:underline font-normal hover:bg-transparent"
                            onClick={() => {
                                setPreviewPrompt(prompt);
                                setPreviewOpen(true);
                            }}
                        >
                            {row.getValue("name")}
                        </Button>
                    );
                },
            },
            {
                accessorKey: "language",
                header: ({ column }: ColumnProps) => {
                    return (
                        <Button
                            variant="ghost"
                            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                            className="w-full flex justify-start"
                        >
                            {dict.adminPrompts.table.language}
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    );
                },
                cell: ({ row }: CellProps) => {
                    const language = row.getValue("language") as string;
                    return <div className="pl-4"><Badge variant="secondary">{language.split('-')[0]}</Badge></div>;
                },
            },
            {
                accessorKey: "type",
                header: ({ column }: ColumnProps) => {
                    return (
                        <Button
                            variant="ghost"
                            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                            className="w-full flex justify-start"
                        >
                            {dict.adminPrompts.table.type}
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    );
                },
                cell: ({ row }: CellProps) => {
                    const type = row.getValue("type") as string;
                    return (
                        <div className="pl-4">
                            <Badge variant="destructive">{type}</Badge>
                        </div>
                    );
                },
            },
            {
                accessorKey: "format",
                header: ({ column }: ColumnProps) => {
                    return (
                        <Button
                            variant="ghost"
                            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                            className="w-full flex justify-start"
                        >
                            Format
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    );
                },
                cell: ({ row }: CellProps) => {
                    const format = row.getValue("format") as string;
                    return <div className="pl-4"><Badge variant={format === 'JSON' ? 'default' : 'outline'}>{format}</Badge></div>;
                },
            },
            {
                accessorKey: "updatedAt",
                header: ({ column }: ColumnProps) => {
                    return (
                        <Button
                            variant="ghost"
                            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                            className="w-full flex justify-start"
                        >
                            {dict.adminPrompts.table.updatedAt}
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    );
                },
                cell: ({ row }: CellProps) => {
                    const prompt = row.original;
                    // Get the most recent version's creation date
                    const latestVersion = prompt.versions[0]; // versions are already ordered by createdAt desc
                    const latestDate = latestVersion ? new Date(latestVersion.createdAt) : new Date(prompt.updatedAt);
                    return <div className="pl-4">{formatDate(latestDate)}</div>;
                },
            },
            {
                id: "actions",
                cell: ({ row }: CellProps) => {
                    const prompt = row.original;

                    const handleDelete = async () => {
                        try {
                            const response = await fetch(`/api/admin/prompts/${prompt.id}`, {
                                method: "DELETE",
                            });

                            if (!response.ok) {
                                throw new Error(`HTTP error! Status: ${response.status}`);
                            }

                            toast.success(dict.adminPrompts.messages.deleteSuccess);
                            router.refresh();
                        } catch (error) {
                            console.error("Delete error:", error);
                            toast.error(dict.adminPrompts.messages.deleteError);
                        }
                    };

                    return (
                        <>
                            <AlertDialog>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                            <span className="sr-only">
                                                {dict.adminPrompts.table.actions}
                                            </span>
                                            <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuLabel>
                                            {dict.adminPrompts.table.actions}
                                        </DropdownMenuLabel>
                                        <DropdownMenuItem
                                            onSelect={(event) => {
                                                event.preventDefault();
                                                const textarea = document.createElement('textarea');
                                                textarea.value = prompt.id;
                                                textarea.style.position = 'fixed';
                                                textarea.style.left = '0';
                                                textarea.style.top = '0';
                                                textarea.style.opacity = '0';
                                                document.body.appendChild(textarea);
                                                textarea.focus();
                                                textarea.select();
                                                try {
                                                    document.execCommand('copy');
                                                    toast.success(dict.adminPrompts.messages.idCopied);
                                                } catch (err) {
                                                    console.error('Copy failed:', err);
                                                    toast.error(dict.adminPrompts.messages.copyFailed);
                                                }
                                                document.body.removeChild(textarea);
                                            }}
                                        >
                                            <Copy className="mr-2 h-4 w-4" />
                                            {dict.adminPrompts.actions.view}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <Link
                                            href={`/${locale}/admin-prompts/${prompt.id}`}
                                            className="w-full"
                                            passHref
                                            legacyBehavior
                                        >
                                            <DropdownMenuItem>
                                                <Edit className="mr-2 h-4 w-4" />
                                                {dict.adminPrompts.actions.edit}
                                            </DropdownMenuItem>
                                        </Link>
                                        <Link
                                            href={`/${locale}/admin-prompts/${prompt.id}/history`}
                                            className="w-full"
                                            passHref
                                            legacyBehavior
                                        >
                                            <DropdownMenuItem>
                                                <History className="mr-2 h-4 w-4" />
                                                {dict.adminPrompts.actions.history}
                                            </DropdownMenuItem>
                                        </Link>
                                        <DropdownMenuSeparator />
                                        <AlertDialogTrigger asChild>
                                            <DropdownMenuItem
                                                className="text-destructive"
                                                onSelect={(event) => event.preventDefault()}
                                            >
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                {dict.adminPrompts.actions.delete}
                                            </DropdownMenuItem>
                                        </AlertDialogTrigger>
                                    </DropdownMenuContent>
                                </DropdownMenu>

                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>{dict.adminPrompts.messages.deleteTitle}</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            {dict.adminPrompts.messages.deleteConfirmation}
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>{dict.adminPrompts.messages.cancel}</AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={handleDelete}
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                        >
                                            {dict.adminPrompts.messages.delete}
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    );
                },
            },
        ],
        [dict, locale, router]
    );

    const table = useReactTable({
        data,
        columns,
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
        },
    });

    const createQueryString = React.useCallback(
        (params: Record<string, string | number | null>) => {
            const current = new URLSearchParams(
                searchParams ? Array.from(searchParams.entries()) : []
            );

            Object.entries(params).forEach(([key, value]) => {
                if (value === null) {
                    current.delete(key);
                } else {
                    current.set(key, String(value));
                }
            });

            return current.toString();
        },
        [searchParams]
    );

    return (
        <div className="space-y-4">
            {/* Preview Dialog */}
            <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                <DialogContent className="max-w-6xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{previewPrompt?.name}</DialogTitle>
                        <DialogDescription>
                            {previewPrompt?.id}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex items-center justify-between mt-2 mb-4">
                        <div className="flex gap-2">
                            <Badge variant="secondary">{previewPrompt?.language?.split('-')[0]}</Badge>
                            <Badge variant="destructive">{previewPrompt?.type}</Badge>
                        </div>
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={() => {
                                // Simply focus and select all text in the content div
                                const contentDiv = document.querySelector('.dialog-content-container');
                                if (contentDiv) {
                                    // Create a range and select the div content
                                    const range = document.createRange();
                                    range.selectNodeContents(contentDiv);
                                    const selection = window.getSelection();
                                    if (selection) {
                                        selection.removeAllRanges();
                                        selection.addRange(range);

                                        try {
                                            // Try to copy
                                            const success = document.execCommand('copy');
                                            if (success) {
                                                toast.success(dict.adminPrompts.preview.copySuccess);
                                                // Clear selection after successful copy
                                                selection.removeAllRanges();
                                            } else {
                                                toast.info(dict.adminPrompts.preview.copySelected);
                                            }
                                        } catch (err) {
                                            console.error("Copy failed:", err);
                                            toast.info(dict.adminPrompts.preview.copySelected);
                                        }
                                    }
                                }
                            }}
                        >
                            <Copy className="h-4 w-4" />
                        </Button>
                    </div>

                    <div
                        className="mt-4 border rounded-md p-4 bg-muted/50 whitespace-pre-wrap overflow-auto max-h-[50vh] dialog-content-container"
                        tabIndex={0} // Make focusable
                    >
                        {previewPrompt?.versions[0]?.content || 'No content available'}
                    </div>

                    <DialogFooter className="mt-4">
                        <div className="flex-1 text-sm text-muted-foreground">
                            {previewPrompt?.versions[0]?.user?.name && (
                                <span>{dict.adminPrompts.preview.lastUpdated} {previewPrompt.versions[0].user.name || previewPrompt.versions[0].user.email}
                                    {previewPrompt.versions[0].createdAt && (
                                        <span> on {formatDate(new Date(previewPrompt.versions[0].createdAt))}</span>
                                    )}
                                </span>
                            )}
                        </div>
                        <DialogClose asChild>
                            <Button type="button" variant="secondary">
                                {dict.adminPrompts.actions.close}
                            </Button>
                        </DialogClose>
                        <Link href={`/${locale}/admin-prompts/${previewPrompt?.id}`} passHref>
                            <Button>
                                <Edit className="mr-2 h-4 w-4" />
                                {dict.adminPrompts.actions.edit}
                            </Button>
                        </Link>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <div className="flex items-center gap-4">
                <div className="relative w-full sm:max-w-sm">
                    <Input
                        placeholder={dict.adminPrompts.table.search}
                        value={globalFilter}
                        onChange={(event) => setGlobalFilter(event.target.value)}
                        className="pr-8 w-full"
                    />
                    {isSearching && (
                        <div className="absolute right-3 top-2.5">
                            <svg
                                className="animate-spin h-5 w-5 text-muted-foreground"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                            >
                                <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                ></circle>
                                <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                ></path>
                            </svg>
                        </div>
                    )}
                </div>
                <Select
                    value={typeFilter}
                    onValueChange={(value) =>
                        router.push(
                            `${pathname}?${createQueryString({
                                type: value,
                            })}`
                        )
                    }
                >
                    <SelectTrigger className="w-[180px]">
                        <SelectValue
                            placeholder={dict.adminPrompts.table.filterByType}
                        />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">
                            {dict.adminPrompts.table.allTypes}
                        </SelectItem>
                        <SelectItem value="patient">Patient</SelectItem>
                        <SelectItem value="animal">Animal</SelectItem>
                    </SelectContent>
                </Select>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="ml-auto">
                            {dict.adminPrompts.table.columns}{" "}
                            <ChevronDown className="ml-2 h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {table
                            .getAllColumns()
                            .filter((column) => column.getCanHide())
                            .map((column) => {
                                return (
                                    <DropdownMenuCheckboxItem
                                        key={column.id}
                                        className="capitalize"
                                        checked={column.getIsVisible()}
                                        onCheckedChange={(value) =>
                                            column.toggleVisibility(!!value)
                                        }
                                    >
                                        {column.id}
                                    </DropdownMenuCheckboxItem>
                                );
                            })}
                    </DropdownMenuContent>
                </DropdownMenu>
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
                                <TableRow key={row.id}>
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
                                    {dict.adminPrompts.table.noResults}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <div className="flex items-center justify-end space-x-2">
                <div className="flex-1 text-sm text-muted-foreground">
                    {dict.adminPrompts.table.pagination.showing}{" "}
                    {Math.min(data.length, Number(searchParams?.get('pageSize') || 10))}{" "}
                    {dict.adminPrompts.table.pagination.of} {totalItems}{" "}
                    {dict.adminPrompts.table.pagination.results}
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={() => {
                            router.push(`${pathname}?${createQueryString({ page: 1 })}`);
                        }}
                        disabled={initialPage <= 1}
                    >
                        <span className="sr-only">
                            {dict.adminPrompts.table.pagination.firstPage}
                        </span>
                        <ChevronsLeft className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={() => {
                            const prevPage = initialPage - 1;
                            if (prevPage > 0) {
                                router.push(
                                    `${pathname}?${createQueryString({ page: prevPage })}`
                                );
                            }
                        }}
                        disabled={initialPage <= 1}
                    >
                        <span className="sr-only">
                            {dict.adminPrompts.table.pagination.previousPage}
                        </span>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={() => {
                            const nextPage = initialPage + 1;
                            if (nextPage <= pageCount) {
                                router.push(
                                    `${pathname}?${createQueryString({ page: nextPage })}`
                                );
                            }
                        }}
                        disabled={initialPage >= pageCount}
                    >
                        <span className="sr-only">
                            {dict.adminPrompts.table.pagination.nextPage}
                        </span>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={() => {
                            router.push(
                                `${pathname}?${createQueryString({ page: pageCount })}`
                            );
                        }}
                        disabled={initialPage >= pageCount}
                    >
                        <span className="sr-only">
                            {dict.adminPrompts.table.pagination.lastPage}
                        </span>
                        <ChevronsRight className="h-4 w-4" />
                    </Button>
                    <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">
                            {dict.adminPrompts.table.pagination.rowsPerPage}
                        </p>
                        <Select
                            value={(searchParams?.get('pageSize') || '10').toString()}
                            onValueChange={(value) => {
                                router.push(
                                    `${pathname}?${createQueryString({
                                        pageSize: value,
                                        page: 1, // Reset to first page when changing page size
                                    })}`
                                );
                            }}
                        >
                            <SelectTrigger className="h-8 w-[70px]">
                                <SelectValue placeholder={searchParams?.get('pageSize') || '10'} />
                            </SelectTrigger>
                            <SelectContent side="top">
                                {[10, 20, 30, 40, 50].map((pageSize) => (
                                    <SelectItem
                                        key={pageSize}
                                        value={`${pageSize}`}
                                    >
                                        {pageSize}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>
        </div>
    );
} 