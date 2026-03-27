import { auth } from "@/lib/auth/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { DataTable } from "./data-table"
import { Prisma } from "@prisma/client"
import { getDictionary } from "@/lib/lang/getDictionary"
import { ValidLocale } from "@/lib/lang/i18n"

interface PageProps {
    params: Promise<{ lang: ValidLocale }>
    searchParams: Promise<{
        page?: string
        sort?: string
        order?: 'asc' | 'desc'
        search?: string
    }>
}

export default async function AdminUsersPage({ params, searchParams }: PageProps) {
    const [session, { lang }, searchParamsResolved] = await Promise.all([
        auth(),
        params,
        searchParams
    ])
    const resolvedParams = await params;
    const dict = await getDictionary(resolvedParams.lang as ValidLocale);

    if (!session || session.user.role !== "ADMIN") {
        redirect("/")
    }

    const page = Number(searchParamsResolved?.page) || 1
    const { sort, order, search } = searchParamsResolved || {}

    let orderBy: Prisma.UserOrderByWithRelationInput = { createdAt: 'desc' }
    if (sort) {
        orderBy = {
            [sort]: order || 'asc'
        }
    }

    let where: Prisma.UserWhereInput = {}
    if (search) {
        where = {
            OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } }
            ]
        }
    }

    const itemsPerPage = 10
    const skip = (page - 1) * itemsPerPage

    const [users, totalUsers] = await Promise.all([
        prisma.user.findMany({
            take: itemsPerPage,
            skip,
            orderBy,
            where,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                emailVerified: true,
                createdAt: true,
            },
        }),
        prisma.user.count({ where }),
    ])

    const pageCount = Math.ceil(totalUsers / itemsPerPage)

    // Ensure page number is within valid range
    if (page > pageCount && pageCount > 0) {
        redirect(`/${lang}/admin-users?${new URLSearchParams({
            ...(searchParamsResolved as Record<string, string>),
            page: pageCount.toString()
        })}`)
    }

    return (
        <div className="flex-1 flex-col space-y-8">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">{dict.adminUsers.page.title}</h2>
                    <p className="text-muted-foreground">
                        {dict.adminUsers.page.description}
                    </p>
                </div>
            </div>
            <DataTable
                data={users}
                pageCount={pageCount}
                initialPage={page}
                sortingState={{ field: sort, order }}
                searchValue={search}
                dict={dict}
            />
        </div>
    )
} 