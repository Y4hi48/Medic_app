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
    getPaginationRowModel,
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
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Loader2 } from "lucide-react"
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Dictionary } from "@/types/dictionary"
import { columns, Survey } from "./columns"
import { useState } from "react"
import { toast } from "sonner"
import { useServerConfig } from "@/lib/server-config-provider"

interface DataTableProps {
    data: Survey[]
    pageCount: number
    initialPage: number
    sortingState?: {
        field?: string
        order?: 'asc' | 'desc'
    }
    searchValue?: string
    dict: Dictionary
    totalItems: number
}

export function DataTable({
    data,
    pageCount,
    initialPage,
    sortingState,
    searchValue,
    dict,
    totalItems,
}: DataTableProps) {
    const [isRetrying, setIsRetrying] = useState<Record<string, boolean>>({})
    const [isInterrupting, setIsInterrupting] = useState<Record<string, boolean>>({})
    const [isSendingEmail, setIsSendingEmail] = useState<Record<string, boolean>>({})
    const [selectedPdfUrl, setSelectedPdfUrl] = useState<string>("")
    const [pdfDialogOpen, setPdfDialogOpen] = useState(false)

    const { serverConfig } = useServerConfig()

    // 🚀 100% EVENT-BASED: Assume all IN_TREATMENT surveys have active processes
    const activeProcesses = React.useMemo(() => {
        const processes: Record<string, boolean> = {}
        data.forEach(item => {
            if (item.status === "IN_TRAITMENT") {
                processes[item.survey_id] = true
            }
        })
        return processes
    }, [data])

    // PDF viewer functions
    const handleViewPdf = (surveyId: string) => {
        setSelectedPdfUrl(`/api/survey/view-pdf?survey_id=${surveyId}`)
        setPdfDialogOpen(true)
    }

    // Email functions
    const handleSendEmail = async (surveyId: string) => {
        try {
            setIsSendingEmail(prev => ({ ...prev, [surveyId]: true }))

            const response = await fetch('/api/survey/send-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ survey_id: surveyId }),
            })

            const data = await response.json()

            if (data.success) {
                toast.success(dict.adminDashboard.toasts.emailSuccess)
            } else {
                toast.error(dict.adminDashboard.toasts.emailError)
            }
        } catch {
            toast.error(dict.adminDashboard.toasts.generalError)
        } finally {
            setIsSendingEmail(prev => ({ ...prev, [surveyId]: false }))
        }
    }

    // Treatment functions
    const handleRetryTreatment = async (surveyId: string) => {
        try {
            setIsRetrying(prev => ({ ...prev, [surveyId]: true }))

            const response = await fetch('/api/survey/retry-treatment', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    survey_id: surveyId,
                    server: serverConfig
                }),
            })

            const data = await response.json()

            if (data.success) {
                toast.success(dict.adminDashboard.toasts.retrySuccess)
                // Events will handle refresh automatically
            } else {
                toast.error(dict.adminDashboard.toasts.retryError)
            }
        } catch {
            toast.error(dict.adminDashboard.toasts.generalError)
        } finally {
            setIsRetrying(prev => ({ ...prev, [surveyId]: false }))
        }
    }

    const handleInterruptTreatment = async (surveyId: string) => {
        try {
            setIsInterrupting(prev => ({ ...prev, [surveyId]: true }))

            const response = await fetch('/api/survey/interrupt-treatment', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ survey_id: surveyId }),
            })

            const data = await response.json()

            if (data.success) {
                toast.success(dict.adminDashboard.toasts.interruptSuccess)
                // Events will handle refresh automatically
            } else {
                toast.error(dict.adminDashboard.toasts.interruptError)
            }
        } catch {
            toast.error(dict.adminDashboard.toasts.generalError)
        } finally {
            setIsInterrupting(prev => ({ ...prev, [surveyId]: false }))
        }
    }

    // 🚀 100% EVENT-BASED - NO PROCESS STATUS CHECKING!
    // Parent component (SurveysClient) handles SSE events and data refresh

    const columnDefs = React.useMemo(
        () => columns(
            dict,
            handleViewPdf,
            handleSendEmail,
            handleRetryTreatment,
            handleInterruptTreatment,
            isSendingEmail,
            isRetrying,
            isInterrupting,
            activeProcesses
        ),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [dict, isSendingEmail, isRetrying, isInterrupting, activeProcesses]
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
        getPaginationRowModel: getPaginationRowModel(),
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
            pagination: {
                pageIndex: initialPage - 1,
                pageSize: 10,
            },
        },
        manualPagination: true,
        pageCount,
    })

    // Helper function to calculate page indexes
    const calculatePageIndexes = () => {
        const currentPage = initialPage
        const itemsPerPage = 10
        const startIndex = (currentPage - 1) * itemsPerPage + 1
        const endIndex = Math.min(currentPage * itemsPerPage, totalItems)
        return { startIndex, endIndex }
    }

    const { startIndex, endIndex } = calculatePageIndexes()

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex flex-1 items-center space-x-2">
                    <div className="relative flex-1 max-w-sm">
                        <Input
                            placeholder="Search surveys..."
                            value={globalFilter}
                            onChange={(e) => setGlobalFilter(e.target.value)}
                            className="h-8 w-full lg:w-[300px] pl-8"
                        />
                        {isSearching && (
                            <div className="absolute left-2.5 top-2.5">
                                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                            </div>
                        )}
                    </div>

                </div>
                <div className="flex items-center space-x-2">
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
                                    )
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
                                    colSpan={table.getAllColumns().length}
                                    className="h-24 text-center"
                                >
                                    {dict.adminDashboard.charts.recentSurveys.table?.noResults || "No results found."}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <div className="flex items-center justify-between space-x-6 py-4">
                <div className="text-sm text-muted-foreground">
                    {dict.adminPrompts.table.pagination.showing} <span className="font-medium">{startIndex}</span> {dict.adminPrompts.table.pagination.of}{" "}
                    <span className="font-medium">{endIndex}</span> {dict.adminPrompts.table.pagination.of}{" "}
                    <span className="font-medium">{totalItems}</span> {dict.adminPrompts.table.pagination.results}
                </div>
                <div className="flex items-center space-x-2">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => {
                            router.push(`${pathname}?${createQueryString({ page: 1 })}`)
                        }}
                        disabled={initialPage === 1}
                        title={dict.adminPrompts.table.pagination.firstPage}
                    >
                        <ChevronsLeft className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => {
                            router.push(`${pathname}?${createQueryString({ page: initialPage - 1 })}`)
                        }}
                        disabled={initialPage === 1}
                        title={dict.adminPrompts.table.pagination.previousPage}
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex w-[100px] items-center justify-center text-sm font-medium">
                        {dict.adminPrompts.table.pagination.page?.replace('{page}', initialPage.toString()).replace('{total}', table.getPageCount().toString()) || `Page ${initialPage} of ${table.getPageCount()}`}
                    </div>
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => {
                            router.push(`${pathname}?${createQueryString({ page: initialPage + 1 })}`)
                        }}
                        disabled={initialPage === pageCount}
                        title={dict.adminPrompts.table.pagination.nextPage}
                    >
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => {
                            router.push(`${pathname}?${createQueryString({ page: pageCount })}`)
                        }}
                        disabled={initialPage === pageCount}
                        title={dict.adminPrompts.table.pagination.lastPage}
                    >
                        <ChevronsRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* PDF Viewer Dialog */}
            <Dialog open={pdfDialogOpen} onOpenChange={setPdfDialogOpen}>
                <DialogContent className="sm:max-w-[90%] max-h-[90vh] p-0">
                    <DialogHeader className="p-4 pb-0">
                        <DialogTitle>{dict.adminDashboard.charts.recentSurveys.pdfViewer.title}</DialogTitle>
                        <DialogDescription>
                            {dict.adminDashboard.charts.recentSurveys.pdfViewer.description}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="p-0 w-full h-[calc(90vh-80px)]">
                        {selectedPdfUrl && (
                            <iframe
                                src={`${selectedPdfUrl}#toolbar=0&view=FitH`}
                                className="w-full h-full border-0"
                                title="Survey PDF"
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
} 