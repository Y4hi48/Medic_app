import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/auth'
import { ValidLocale } from '@/lib/lang/i18n'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import AdminTemplatesClient from './admin-templates-client'

interface AdminTemplatesPageProps {
    params: { lang: ValidLocale }
    searchParams: {
        page?: string
        pageSize?: string
        sort?: string
        order?: string
        search?: string
        category?: string
    }
}

export default async function AdminTemplatesPage({ params, searchParams }: AdminTemplatesPageProps) {
    // CRITICAL: Server-side session check for security
    const session = await auth()
    if (!session || session.user.role !== 'ADMIN') {
        redirect(`/${params.lang}/signin`)
    }

    return (
        <div className="flex-1 flex-col space-y-8">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">
                        Templates Management
                    </h2>
                    <p className="text-muted-foreground">
                        Manage HTML templates and CSS files for different languages and server
                        configurations
                    </p>
                </div>
                <div className="flex items-center space-x-2">
                    <Link href={`/${params.lang}/admin-templates/new`}>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            New Template
                        </Button>
                    </Link>
                </div>
            </div>
            <AdminTemplatesClient searchParams={searchParams} />
        </div>
    )
} 