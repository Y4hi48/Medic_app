"use client"

import * as React from "react"
import {
    ColumnFiltersState,
    SortingState,
    VisibilityState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getSortedRowModel,
    useReactTable,
} from "@tanstack/react-table"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Dictionary } from "@/types/dictionary"
import { columns } from "./columns"
import { User } from "./columns"

interface DataTableProps {
    data: User[]
    pageCount: number
    initialPage: number
    sortingState?: {
        field?: string
        order?: 'asc' | 'desc'
    }
    searchValue?: string
    dict: Dictionary
}

export function DataTable({
    data,
    pageCount,
    initialPage,
    sortingState,
    searchValue,
    dict,
}: DataTableProps) {
    const columnDefs = React.useMemo(
        () => columns(dict),
        [dict]
    )

    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const [sorting, setSorting] = React.useState<SortingState>([])
    const [globalFilter, setGlobalFilter] = React.useState(searchValue || "")
    const [isSearching, setIsSearching] = React.useState(false)
    const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
    const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
    const [rowSelection, setRowSelection] = React.useState({})

    const createQueryString = React.useCallback(
        (params: Record<string, string | number | null>) => {
            const newSearchParams = new URLSearchParams(searchParams?.toString())
            const currentPage = searchParams?.get('page')

            // Preserve the current page unless explicitly changed
            if (currentPage && !params.hasOwnProperty('page')) {
                newSearchParams.set('page', currentPage)
            }

            Object.entries(params).forEach(([key, value]) => {
                if (value === null) {
                    newSearchParams.delete(key)
                } else {
                    newSearchParams.set(key, String(value))
                }
            })

            return newSearchParams.toString()
        },
        [searchParams]
    )

    // Handle sorting changes
    const handleSortingChange = React.useCallback(
        (updaterOrValue: SortingState | ((old: SortingState) => SortingState)) => {
            const updatedSorting = typeof updaterOrValue === 'function'
                ? updaterOrValue(sorting)
                : updaterOrValue

            setSorting(updatedSorting)

            if (!pathname) return;

            // Create a new URLSearchParams with all existing parameters
            const newParams = new URLSearchParams(searchParams?.toString())
            const currentPage = searchParams?.get('page')

            // Preserve the current page if it exists
            if (currentPage) {
                newParams.set('page', currentPage)
            }

            if (updatedSorting.length > 0) {
                const { id, desc } = updatedSorting[0]
                newParams.set('sort', id)
                newParams.set('order', desc ? 'desc' : 'asc')
            } else {
                newParams.delete('sort')
                newParams.delete('order')
            }

            const queryString = newParams.toString()
            router.push(`${pathname}${queryString ? `?${queryString}` : ''}`)
        },
        [pathname, router, sorting, searchParams]
    )

    // Handle search with debounce
    React.useEffect(() => {
        // Don't trigger search if the input is empty and there's no previous search
        if (!globalFilter && !searchParams?.get('search')) {
            setIsSearching(false)
            return
        }

        setIsSearching(true)
        const handler = setTimeout(() => {
            const newParams = new URLSearchParams(searchParams?.toString())

            if (globalFilter) {
                newParams.set('search', globalFilter)
                newParams.set('page', '1')
            } else {
                newParams.delete('search')
            }

            const queryString = newParams.toString()
            const url = `${pathname}${queryString ? `?${queryString}` : ''}`

            // Use router.replace instead of push to avoid adding to history
            router.replace(url, { scroll: false })
            setIsSearching(false)
        }, 500) // Increased debounce time to 500ms for better typing experience

        return () => {
            clearTimeout(handler)
            // Don't set isSearching to false on cleanup to avoid flickering
        }
    }, [globalFilter, pathname, router, searchParams])

    // Initialize search state from URL
    React.useEffect(() => {
        if (searchValue !== undefined) {
            setGlobalFilter(searchValue)
        }
    }, [searchValue])

    // Initialize sorting state from props
    React.useEffect(() => {
        if (sortingState?.field) {
            setSorting([
                {
                    id: sortingState.field,
                    desc: sortingState.order === 'desc'
                }
            ])
        }
    }, [sortingState])

    const table = useReactTable({
        data,
        columns: columnDefs,
        getCoreRowModel: getCoreRowModel(),
        onSortingChange: handleSortingChange,
        getSortedRowModel: getSortedRowModel(),
        onColumnFiltersChange: setColumnFilters,
        getFilteredRowModel: getFilteredRowModel(),
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
            pagination: {
                pageIndex: initialPage - 1,
                pageSize: 10,
            },
            globalFilter,
        },
        onGlobalFilterChange: setGlobalFilter,
        pageCount: pageCount,
        manualPagination: true,
        manualSorting: true,
        manualFiltering: true,
    })

    return (
        <div className="w-full">
            <div className="flex flex-col sm:flex-row items-center sm:justify-between py-4 gap-2">
                <div className="relative w-full sm:max-w-sm">
                    <Input
                        placeholder={dict.adminUsers.table.search}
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
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="w-full sm:w-auto">
                            {dict.adminUsers.table.columns} <ChevronDown className="ml-2 h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-[200px]">
                        {table
                            .getAllColumns()
                            .filter((column) => column.getCanHide())
                            .map((column) => {
                                let headerText = column.id;
                                if (column.id === 'name') headerText = dict.adminUsers.table.headers.name;
                                else if (column.id === 'email') headerText = dict.adminUsers.table.headers.email;
                                else if (column.id === 'role') headerText = dict.adminUsers.table.headers.role;
                                else if (column.id === 'emailVerified') headerText = dict.adminUsers.table.headers.status;
                                else if (column.id === 'createdAt') headerText = dict.adminUsers.table.headers.joined;
                                else if (column.id === 'actions') headerText = dict.adminUsers.table.actions.title;

                                return (
                                    <DropdownMenuCheckboxItem
                                        key={column.id}
                                        className="capitalize"
                                        checked={column.getIsVisible()}
                                        onCheckedChange={(value) =>
                                            column.toggleVisibility(!!value)
                                        }
                                    >
                                        {headerText}
                                    </DropdownMenuCheckboxItem>
                                )
                            })}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <div className="rounded-md border overflow-x-auto">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead key={header.id} className="whitespace-nowrap">
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                    header.column.columnDef.header,
                                                    header.getContext()
                                                )}
                                        </TableHead>
                                    )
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
                                        <TableCell key={cell.id} className="whitespace-nowrap">
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columnDefs.length} className="h-24 text-center">
                                    {dict.adminUsers.table.noResults}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2 py-4">
                <div className="flex-1 text-sm text-muted-foreground text-center sm:text-left">
                    {dict.adminUsers.table.pagination.selected
                        .replace("{selected}", table.getFilteredSelectedRowModel().rows.length.toString())
                        .replace("{total}", table.getFilteredRowModel().rows.length.toString())}
                </div>
                <div className="flex items-center gap-4 sm:gap-6 lg:gap-8">
                    <div className="flex items-center gap-2">
                        <p className="text-sm font-medium whitespace-nowrap">
                            {dict.adminUsers.table.pagination.page
                                .replace("{page}", initialPage.toString())
                                .replace("{total}", pageCount.toString())}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                                if (!pathname) return;
                                router.push(`${pathname}?${createQueryString({ page: 1 })}`)
                            }}
                            disabled={initialPage <= 1}
                        >
                            <span className="sr-only">{dict.adminUsers.table.pagination.firstPage}</span>
                            <ChevronsLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                                if (!pathname) return;
                                const prevPage = initialPage - 1;
                                if (prevPage > 0) {
                                    router.push(`${pathname}?${createQueryString({ page: prevPage })}`);
                                }
                            }}
                            disabled={initialPage <= 1}
                        >
                            <span className="sr-only">{dict.adminUsers.table.pagination.previousPage}</span>
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                                if (!pathname) return;
                                const nextPage = initialPage + 1;
                                if (nextPage <= pageCount) {
                                    router.push(`${pathname}?${createQueryString({ page: nextPage })}`);
                                }
                            }}
                            disabled={initialPage >= pageCount}
                        >
                            <span className="sr-only">{dict.adminUsers.table.pagination.nextPage}</span>
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                                if (!pathname) return;
                                router.push(`${pathname}?${createQueryString({ page: pageCount })}`);
                            }}
                            disabled={initialPage >= pageCount}
                        >
                            <span className="sr-only">{dict.adminUsers.table.pagination.lastPage}</span>
                            <ChevronsRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
} 