import { auth } from "@/lib/auth/auth"
import { redirect } from "next/navigation"

export default async function AdminLayout({
    children,
    params,
}: {
    children: React.ReactNode
    params: { lang: string }
}) {
    const session = await auth()

    if (!session || session.user.role !== "ADMIN") {
        redirect(`/${params.lang}/recent-activities`)
    }

    return <>{children}</>
} 