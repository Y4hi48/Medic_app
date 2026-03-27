import { AppSidebar } from "@/components/nav/app-sidebar"
import SessionNavbar from "@/components/nav/session-navbar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { requireAuth } from "@/lib/auth/session"
import { getDictionary } from "@/lib/lang/getDictionary"
import { ValidLocale } from "@/lib/lang/i18n"
import { redirect } from "next/navigation"
import React from "react"
import { ChatbotPopup } from "@/components/chatbot/chatbot-popup"

interface LayoutProps {
    children: React.ReactNode
    params: Promise<{ lang: ValidLocale }>
}

export default async function ProtectedLayout({
    children,
    params,
}: LayoutProps) {
    const session = await requireAuth()
    const { lang } = await params
    const dict = await getDictionary(lang)

    if (!session?.user) {
        const searchParams = new URLSearchParams()
        searchParams.set("callbackUrl", `/${lang}/admin-dashboard`)
        redirect(`/${lang}/signin?${searchParams.toString()}`)
    }

    return (
        <div className="flex flex-col">
            <SessionNavbar user={session.user} dict={dict} />
            <SidebarProvider>
                <AppSidebar user={session.user} dict={dict} />
                <div className="relative w-full pt-16">
                    <main className="p-4 w-full">
                        {children}
                    </main>
                </div>
            </SidebarProvider>
            {/* Chatbot popup - available throughout protected area */}
            <ChatbotPopup />
        </div>
    )
} 