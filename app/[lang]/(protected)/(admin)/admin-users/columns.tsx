"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { UserRole } from "@prisma/client"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { ArrowUpDown, MoreHorizontal, Copy } from "lucide-react"
import { toast } from "sonner"
import copy from 'copy-to-clipboard'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Dictionary } from "@/types/dictionary"

export type User = {
    id: string
    name: string | null
    email: string
    role: UserRole
    emailVerified: boolean | null
    createdAt: Date
}

// Helper function for consistent date formatting
const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    })
}

const copyToClipboard = (text: string, dict: Dictionary) => {
    const copied = copy(text);
    if (copied) {
        toast.success(dict.adminUsers.table.messages.idCopied);
    } else {
        toast.error(dict.adminUsers.table.messages.idCopyFailed);
    }
}

export const columns = (dict: Dictionary): ColumnDef<User>[] => [
    {
        id: "select",
        header: ({ table }) => (
            <Checkbox
                checked={
                    table.getIsAllPageRowsSelected() ||
                    (table.getIsSomePageRowsSelected() && "indeterminate")
                }
                onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                aria-label={dict.adminUsers.table.select.all}
            />
        ),
        cell: ({ row }) => (
            <Checkbox
                checked={row.getIsSelected()}
                onCheckedChange={(value) => row.toggleSelected(!!value)}
                aria-label={dict.adminUsers.table.select.row}
            />
        ),
        enableSorting: false,
        enableHiding: false,
        enableGlobalFilter: false,
    },
    {
        accessorKey: "name",
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    className="w-full flex justify-start"
                >
                    {dict.adminUsers.table.headers.name}
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
            )
        },
        cell: ({ row }) => <div className="pl-4">{row.getValue("name") || dict.adminUsers.table.cells.noName}</div>,
        enableGlobalFilter: true,
    },
    {
        accessorKey: "email",
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    className="w-full flex justify-start"
                >
                    {dict.adminUsers.table.headers.email}
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
            )
        },
        cell: ({ row }) => <div className="pl-4">{row.getValue("email")}</div>,
        enableGlobalFilter: true,
    },
    {
        accessorKey: "role",
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    className="w-full flex justify-start"
                >
                    {dict.adminUsers.table.headers.role}
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
            )
        },
        cell: ({ row }) => {
            const role = row.getValue("role") as UserRole
            return (
                <div className="pl-4">
                    <Badge variant={role === "ADMIN" ? "destructive" : "default"}>
                        {role}
                    </Badge>
                </div>
            )
        },
        sortingFn: (rowA, rowB, columnId) => {
            const a = rowA.getValue(columnId) as UserRole
            const b = rowB.getValue(columnId) as UserRole

            // Custom sort order: ADMIN first, then USER
            const roleOrder = { ADMIN: 0, USER: 1 }
            return roleOrder[a] - roleOrder[b]
        },
        filterFn: (row, id, value) => {
            return value.includes(row.getValue(id))
        },
    },
    {
        accessorKey: "emailVerified",
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    className="w-full flex justify-start"
                >
                    {dict.adminUsers.table.headers.status}
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
            )
        },
        cell: ({ row }) => {
            const verified = row.getValue("emailVerified")
            return (
                <div className="flex w-[100px] items-center">
                    {verified ? (
                        <Badge variant="default">{dict.adminUsers.table.cells.verified}</Badge>
                    ) : (
                        <Badge variant="destructive">{dict.adminUsers.table.cells.unverified}</Badge>
                    )}
                </div>
            )
        },
        enableSorting: true,
    },
    {
        accessorKey: "createdAt",
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    {dict.adminUsers.table.headers.joined}
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
            )
        },
        cell: ({ row }) => {
            const date = row.getValue("createdAt") as Date
            return formatDate(date)
        }
    },
    {
        id: "actions",
        cell: ({ row }) => {
            const user = row.original

            return (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">{dict.adminUsers.table.actions.title}</span>
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>{dict.adminUsers.table.actions.title}</DropdownMenuLabel>
                        <DropdownMenuItem
                            onSelect={(event) => {
                                event.preventDefault();
                                copyToClipboard(user.id, dict);
                            }}
                        >
                            <Copy className="mr-2 h-4 w-4" />
                            {dict.adminUsers.table.actions.copyId}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>
                            {dict.adminUsers.table.actions.viewDetails}
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                            {dict.adminUsers.table.actions.edit}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )
        },
    },
] 