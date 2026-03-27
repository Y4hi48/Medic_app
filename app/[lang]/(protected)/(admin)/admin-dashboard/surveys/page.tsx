import { auth } from "@/lib/auth/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { SurveysClient } from "./surveys-client"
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

export default async function AdminSurveysPage({ params, searchParams }: PageProps) {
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

    let orderBy: Prisma.SurveyOrderByWithRelationInput = { date_creation: 'desc' }
    if (sort) {
        if (sort === 'user') {
            // Special handling for sorting by user
            orderBy = {
                user: {
                    name: order || 'asc'
                }
            }
        } else {
            orderBy = {
                [sort]: order || 'asc'
            }
        }
    }

    let where: Prisma.SurveyWhereInput = {}
    if (search) {
        where = {
            OR: [
                { survey_id: { contains: search, mode: 'insensitive' } },
                { user: { name: { contains: search, mode: 'insensitive' } } },
                { user: { email: { contains: search, mode: 'insensitive' } } }
            ]
        }
    }

    const itemsPerPage = 10
    const skip = (page - 1) * itemsPerPage

    const [surveys, totalSurveys] = await Promise.all([
        prisma.survey.findMany({
            take: itemsPerPage,
            skip,
            orderBy,
            where,
            select: {
                id: true,
                survey_id: true,
                status: true,
                payment_status: true,
                date_creation: true,
                user: {
                    select: {
                        name: true,
                        email: true
                    }
                }
            },
        }),
        prisma.survey.count({ where }),
    ])

    const pageCount = Math.ceil(totalSurveys / itemsPerPage)

    // Ensure page number is within valid range
    if (page > pageCount && pageCount > 0) {
        redirect(`/${lang}/admin-dashboard/surveys?${new URLSearchParams({
            ...(searchParamsResolved as Record<string, string>),
            page: pageCount.toString()
        })}`)
    }

    // Transform data to match the client component's expected structure
    const processedSurveys = surveys.map(survey => ({
        ...survey,
        date_creation: new Date(survey.date_creation)
    }));

    return (
        <SurveysClient
            initialData={processedSurveys}
            pageCount={pageCount}
            initialPage={page}
            sortingState={{ field: sort, order }}
            searchValue={search}
            dict={dict}
            totalItems={totalSurveys}
        />
    )
} 