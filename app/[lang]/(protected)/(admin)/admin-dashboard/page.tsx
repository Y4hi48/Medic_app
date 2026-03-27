import { Metadata } from "next"
import { prisma } from "@/lib/prisma"
import { getDictionary } from "@/lib/lang/getDictionary"
import { ValidLocale } from "@/lib/lang/i18n"
import { DashboardClient, ProcessedDashboardData } from "./dashboard-client"
import { auth } from "@/lib/auth/auth"
import { redirect } from "next/navigation"

interface PageProps {
    params: Promise<{ lang: ValidLocale }>
}

export const metadata: Metadata = {
    title: "Admin Dashboard",
    description: "Admin dashboard with analytics and monitoring",
}

async function getData() {
    // Get total users count
    const totalUsers = await prisma.user.count()

    // Get users by role
    const usersByRole = await prisma.user.groupBy({
        by: ['role'],
        _count: true,
    })

    // Get surveys by status
    const surveysByStatus = await prisma.survey.groupBy({
        by: ['status'],
        _count: true,
    })

    // Get surveys by payment status
    const surveysByPayment = await prisma.survey.groupBy({
        by: ['payment_status'],
        _count: true,
    })

    // Get recent surveys
    const recentSurveys = await prisma.survey.findMany({
        take: 10,
        orderBy: {
            date_creation: 'desc'
        },
        include: {
            user: {
                select: {
                    name: true,
                    email: true
                }
            }
        }
    })

    // Get surveys created in the last 30 days
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const surveysLast30Days = await prisma.survey.groupBy({
        by: ['date_creation'],
        where: {
            date_creation: {
                gte: thirtyDaysAgo
            }
        },
        _count: true,
    })

    return {
        totalUsers,
        usersByRole,
        surveysByStatus,
        surveysByPayment,
        recentSurveys,
        surveysLast30Days
    }
}

export default async function AdminDashboardPage({ params }: PageProps) {
    const [session, resolvedParams] = await Promise.all([
        auth(),
        params
    ]);

    if (!session || session.user.role !== "ADMIN") {
        redirect("/");
    }

    const [rawData, dict] = await Promise.all([
        getData(),
        getDictionary(resolvedParams.lang as ValidLocale)
    ]);

    // Transform data to match the client component's expected structure
    const processedData = {
        totalUsers: rawData.totalUsers,
        usersByRole: rawData.usersByRole,
        surveysByStatus: rawData.surveysByStatus,
        surveysByPayment: rawData.surveysByPayment,
        recentSurveys: rawData.recentSurveys.map(survey => ({
            survey_id: survey.survey_id,
            status: survey.status,
            payment_status: survey.payment_status,
            date_creation: new Date(survey.date_creation),
            user: {
                name: survey.user.name,
                email: survey.user.email
            }
        })),
        surveysLast30Days: rawData.surveysLast30Days.map(item => ({
            date_creation: new Date(item.date_creation),
            _count: item._count
        }))
    } as ProcessedDashboardData;

    return <DashboardClient initialData={processedData} dict={dict} />;
} 