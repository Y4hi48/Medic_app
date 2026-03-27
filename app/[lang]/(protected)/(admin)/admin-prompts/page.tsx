import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/auth'
import { getDictionary } from '@/lib/lang/getDictionary'
import { ValidLocale } from '@/lib/lang/i18n'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import AdminPromptsClient from './admin-prompts-client'

interface AdminPromptsPageProps {
    params: { lang: ValidLocale }
    searchParams: {
        page?: string
        pageSize?: string
        sort?: string
        order?: string
        search?: string
        type?: string
    }
}

export default async function AdminPromptsPage({ params, searchParams }: AdminPromptsPageProps) {
    // CRITICAL: Server-side session check for security
    const session = await auth()
    if (!session || session.user.role !== 'ADMIN') {
        redirect(`/${params.lang}/signin`)
    }

    const dict = await getDictionary(params.lang)

    return (
        <div className="flex-1 flex-col space-y-8">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">
                        {dict.adminPrompts.page.title}
                    </h2>
                    <p className="text-muted-foreground">
                        {dict.adminPrompts.page.description}
                    </p>
                </div>
                <div className="flex items-center space-x-2">
                    <Link href={`/${params.lang}/admin-prompts/new`}>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            {dict.adminPrompts.actions.new}
                        </Button>
                    </Link>
                </div>
            </div>
            <AdminPromptsClient
                dict={dict}
                searchParams={searchParams}
            />
        </div>
    )
} 