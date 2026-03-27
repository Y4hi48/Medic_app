import { auth } from "@/lib/auth/auth"
import { redirect } from "next/navigation"

export default async function UserLayout({
    children,
    params,
}: {
    children: React.ReactNode
    params: { lang: string }
}) {
    const session = await auth()

    if (!session?.user) {
        redirect(`/${params.lang}/signin`)
    }

    return <>{children}</>
} 