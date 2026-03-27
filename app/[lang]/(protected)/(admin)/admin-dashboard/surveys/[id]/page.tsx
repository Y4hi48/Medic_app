import { auth } from "@/lib/auth/auth"
import { redirect } from "next/navigation"
import { getDictionary } from "@/lib/lang/getDictionary"
import { prisma } from "@/lib/prisma"
import { ValidLocale } from "@/lib/lang/i18n"
import SurveyDetail from "./survey-detail"

interface PageProps {
    params: {
        lang: ValidLocale
        id: string
    }
}

export default async function SurveyDetailPage({ params }: PageProps) {
    const { lang, id } = await params;
    const session = await auth()

    if (!session?.user || session.user.role !== "ADMIN") {
        redirect("/")
    }

    const dict = await getDictionary(lang)

    const survey = await prisma.survey.findUnique({
        where: {
            survey_id: id,
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                },
            },
        },
    })

    if (!survey) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
                <h1 className="text-2xl font-semibold">Survey Not Found</h1>
                <p className="text-muted-foreground">The survey you are looking for does not exist.</p>
                <a
                    href={`/${lang}/admin-dashboard/surveys`}
                    className="text-primary hover:underline"
                >
                    Return to Surveys
                </a>
            </div>
        )
    }

    return <SurveyDetail survey={survey} dict={dict} lang={lang} />
} 