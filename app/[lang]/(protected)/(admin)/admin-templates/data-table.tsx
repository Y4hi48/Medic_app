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

interface Template {
    id: string;
    name: string;
    language: string;
    category: string;
    type: string;
    isActive: boolean;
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
    data: Template[];
    pageCount: number;
    initialPage: number;
    searchValue?: string;
    categoryFilter?: string;
}

interface ColumnProps {
    column: Column<Template>;
}

interface CellProps {
    row: Row<Template>;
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

export default function DataTable({
    data,
    pageCount,
    initialPage,
    searchValue,
    categoryFilter,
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
    const [previewTemplate, setPreviewTemplate] = React.useState<Template | null>(null);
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
                            Name
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    );
                },
                cell: ({ row }: CellProps) => {
                    const template = row.original;
                    return (
                        <Button
                            variant="ghost"
                            className="pl-4 text-left hover:underline font-normal hover:bg-transparent"
                            onClick={() => {
                                setPreviewTemplate(template);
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
                            Language
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    );
                },
                cell: ({ row }: CellProps) => {
                    const language = row.getValue("language") as string;
                    const displayLanguage = language === "all" ? "Global" : language.split('-')[0];
                    return <div className="pl-4"><Badge variant="secondary">{displayLanguage}</Badge></div>;
                },
            },
            {
                accessorKey: "category",
                header: ({ column }: ColumnProps) => {
                    return (
                        <Button
                            variant="ghost"
                            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                            className="w-full flex justify-start"
                        >
                            Category
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    );
                },
                cell: ({ row }: CellProps) => {
                    const category = row.getValue("category") as string;
                    return (
                        <div className="pl-4">
                            <Badge variant="destructive">{category}</Badge>
                        </div>
                    );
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
                            Type
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    );
                },
                cell: ({ row }: CellProps) => {
                    const type = row.getValue("type") as string;
                    return <div className="pl-4"><Badge variant={type === 'HTML' ? 'default' : 'outline'}>{type}</Badge></div>;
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
                            Updated At
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    );
                },
                cell: ({ row }: CellProps) => {
                    const template = row.original;
                    // Get the most recent version's creation date
                    const latestVersion = template.versions[0]; // versions are already ordered by createdAt desc
                    const latestDate = latestVersion ? new Date(latestVersion.createdAt) : new Date(template.updatedAt);
                    return <div className="pl-4">{formatDate(latestDate)}</div>;
                },
            },
            {
                id: "actions",
                cell: ({ row }: CellProps) => {
                    const template = row.original;

                    const handleDelete = async () => {
                        try {
                            const response = await fetch(`/api/admin/templates/${template.id}`, {
                                method: "DELETE",
                            });

                            if (!response.ok) {
                                throw new Error(`HTTP error! Status: ${response.status}`);
                            }

                            toast.success("Template deleted successfully");
                            router.refresh();
                        } catch (error) {
                            console.error("Delete error:", error);
                            toast.error("Failed to delete template");
                        }
                    };

                    return (
                        <>
                            <AlertDialog>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                            <span className="sr-only">Actions</span>
                                            <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                        <DropdownMenuItem
                                            onSelect={(event) => {
                                                event.preventDefault();
                                                const textarea = document.createElement('textarea');
                                                textarea.value = template.id;
                                                textarea.style.position = 'fixed';
                                                textarea.style.left = '0';
                                                textarea.style.top = '0';
                                                textarea.style.opacity = '0';
                                                document.body.appendChild(textarea);
                                                textarea.focus();
                                                textarea.select();
                                                try {
                                                    document.execCommand('copy');
                                                    toast.success("Template ID copied to clipboard");
                                                } catch (err) {
                                                    console.error('Copy failed:', err);
                                                    toast.error("Failed to copy ID");
                                                }
                                                document.body.removeChild(textarea);
                                            }}
                                        >
                                            <Copy className="mr-2 h-4 w-4" />
                                            View
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <Link
                                            href={`/${locale}/admin-templates/${template.id}`}
                                            className="w-full"
                                            passHref
                                            legacyBehavior
                                        >
                                            <DropdownMenuItem>
                                                <Edit className="mr-2 h-4 w-4" />
                                                Edit
                                            </DropdownMenuItem>
                                        </Link>
                                        <Link
                                            href={`/${locale}/admin-templates/${template.id}/history`}
                                            className="w-full"
                                            passHref
                                            legacyBehavior
                                        >
                                            <DropdownMenuItem>
                                                <History className="mr-2 h-4 w-4" />
                                                History
                                            </DropdownMenuItem>
                                        </Link>
                                        <DropdownMenuSeparator />
                                        <AlertDialogTrigger asChild>
                                            <DropdownMenuItem
                                                className="text-destructive"
                                                onSelect={(event) => event.preventDefault()}
                                            >
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                Delete
                                            </DropdownMenuItem>
                                        </AlertDialogTrigger>
                                    </DropdownMenuContent>
                                </DropdownMenu>

                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Delete Template</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Are you sure you want to delete this template? This action cannot be undone.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={handleDelete}
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                        >
                                            Delete
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    );
                },
            },
        ],
        [locale, router]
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

    return (
        <div className="w-full">
            <div className="flex items-center py-4">
                <Input
                    placeholder="Filter templates..."
                    value={globalFilter}
                    onChange={(event) => setGlobalFilter(event.target.value)}
                    className="max-w-sm"
                />
                <div className="ml-auto flex items-center space-x-2">
                    <Select
                        value={categoryFilter || "all"}
                        onValueChange={(value) => {
                            const newParams = new URLSearchParams(searchParams?.toString());
                            if (value === "all") {
                                newParams.delete("category");
                            } else {
                                newParams.set("category", value);
                            }
                            newParams.set("page", "1");
                            router.replace(`${pathname}?${newParams.toString()}`);
                        }}
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Categories</SelectItem>
                            <SelectItem value="patient">Patient</SelectItem>
                            <SelectItem value="animal">Animal</SelectItem>
                        </SelectContent>
                    </Select>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="ml-auto">
                                Columns <ChevronDown className="ml-2 h-4 w-4" />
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
                                    No results.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <div className="flex items-center justify-between space-x-2 py-4">
                <div className="flex-1 text-sm text-muted-foreground">
                    {isSearching ? (
                        "Searching..."
                    ) : (
                        <>
                            {table.getFilteredSelectedRowModel().rows.length} of{" "}
                            {table.getFilteredRowModel().rows.length} row(s) selected.
                        </>
                    )}
                </div>
                <div className="flex items-center space-x-6 lg:space-x-8">
                    <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium">Rows per page</p>
                        <Select
                            value={`${table.getState().pagination.pageSize}`}
                            onValueChange={(value) => {
                                const newParams = new URLSearchParams(searchParams?.toString());
                                newParams.set("pageSize", String(value));
                                newParams.set("page", "1");
                                router.replace(`${pathname}?${newParams.toString()}`);
                            }}
                        >
                            <SelectTrigger className="h-8 w-[70px]">
                                <SelectValue placeholder={table.getState().pagination.pageSize} />
                            </SelectTrigger>
                            <SelectContent side="top">
                                {[10, 20, 30, 40, 50].map((pageSize) => (
                                    <SelectItem key={pageSize} value={`${pageSize}`}>
                                        {pageSize}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex w-[100px] items-center justify-center text-sm font-medium">
                        Page {initialPage} of {pageCount}
                    </div>
                    <div className="flex items-center space-x-2">
                        <Button
                            variant="outline"
                            className="hidden h-8 w-8 p-0 lg:flex"
                            onClick={() => {
                                const newParams = new URLSearchParams(searchParams?.toString());
                                newParams.set("page", "1");
                                router.replace(`${pathname}?${newParams.toString()}`);
                            }}
                            disabled={initialPage <= 1}
                        >
                            <span className="sr-only">Go to first page</span>
                            <ChevronsLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                                const newParams = new URLSearchParams(searchParams?.toString());
                                newParams.set("page", String(initialPage - 1));
                                router.replace(`${pathname}?${newParams.toString()}`);
                            }}
                            disabled={initialPage <= 1}
                        >
                            <span className="sr-only">Go to previous page</span>
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                                const newParams = new URLSearchParams(searchParams?.toString());
                                newParams.set("page", String(initialPage + 1));
                                router.replace(`${pathname}?${newParams.toString()}`);
                            }}
                            disabled={initialPage >= pageCount}
                        >
                            <span className="sr-only">Go to next page</span>
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="hidden h-8 w-8 p-0 lg:flex"
                            onClick={() => {
                                const newParams = new URLSearchParams(searchParams?.toString());
                                newParams.set("page", String(pageCount));
                                router.replace(`${pathname}?${newParams.toString()}`);
                            }}
                            disabled={initialPage >= pageCount}
                        >
                            <span className="sr-only">Go to last page</span>
                            <ChevronsRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Template Preview Dialog */}
            <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                <DialogContent className="max-w-6xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Template Preview: {previewTemplate?.name}</DialogTitle>
                        <DialogDescription>
                            {previewTemplate?.category} template
                            {previewTemplate?.language === "all" ? " (Global)" : ` in ${previewTemplate?.language}`}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex items-center justify-between mt-2 mb-4">
                        <div className="flex gap-2">
                            <Badge variant="secondary">
                                {previewTemplate?.language === "all" ? "Global" : previewTemplate?.language?.split('-')[0]}
                            </Badge>
                            <Badge variant={previewTemplate?.type === 'HTML' ? 'default' : 'outline'}>{previewTemplate?.type}</Badge>
                        </div>
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={() => {
                                const contentDiv = document.querySelector('.dialog-content-container');
                                if (contentDiv) {
                                    const range = document.createRange();
                                    range.selectNodeContents(contentDiv);
                                    const selection = window.getSelection();
                                    if (selection) {
                                        selection.removeAllRanges();
                                        selection.addRange(range);

                                        try {
                                            const success = document.execCommand('copy');
                                            if (success) {
                                                toast.success("Template content copied to clipboard");
                                                selection.removeAllRanges();
                                            } else {
                                                toast.info("Template content selected for copying");
                                            }
                                        } catch (err) {
                                            console.error("Copy failed:", err);
                                            toast.info("Template content selected for copying");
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
                        tabIndex={0}
                    >
                        {previewTemplate?.versions[0]?.content || 'No content available'}
                    </div>

                    <DialogFooter className="mt-4">
                        <div className="flex-1 text-sm text-muted-foreground">
                            {previewTemplate?.versions[0]?.user?.name && (
                                <span>Last updated by {previewTemplate.versions[0].user.name || previewTemplate.versions[0].user.email}
                                    {previewTemplate.versions[0].createdAt && (
                                        <span> on {formatDate(new Date(previewTemplate.versions[0].createdAt))}</span>
                                    )}
                                </span>
                            )}
                        </div>
                        <DialogClose asChild>
                            <Button type="button" variant="secondary">
                                Close
                            </Button>
                        </DialogClose>
                        <Link href={`/${locale}/admin-templates/${previewTemplate?.id}`} passHref>
                            <Button>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                            </Button>
                        </Link>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
} 