'use client';

import { Activity, BarChart, File, Brain, Users, LayoutDashboard, Text, FileCode } from "lucide-react"
import { Session } from "next-auth"
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
} from "@/components/ui/sidebar"
import Link from "next/link";
import { useLanguage } from "@/lib/lang/language-provider";
import { Separator } from "@/components/ui/separator"
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Dictionary } from "@/types/dictionary";

interface AppSidebarProps {
    user: Session['user']
    dict: Dictionary
}

export function AppSidebar({ user, dict }: AppSidebarProps) {
    const { locale } = useLanguage();
    const pathname = usePathname();

    // Admin-only menu items - Moved to top
    const adminItems = [
        {
            title: dict.navigation.sidebar.adminDashboard,
            url: `/${locale}/admin-dashboard`,
            icon: LayoutDashboard,
        },
        {
            title: dict.navigation.sidebar.userManagement,
            url: `/${locale}/admin-users`,
            icon: Users,
        },
        {
            title: dict.navigation.sidebar.managePrompts,
            url: `/${locale}/admin-prompts`,
            icon: Text,
        },
        {
            title: dict.navigation.sidebar.manageTemplates || "Manage Templates",
            url: `/${locale}/admin-templates`,
            icon: FileCode,
        },
        {
            title: dict.navigation.sidebar.aiConfigs,
            url: `/${locale}/admin-ai-configs`,
            icon: Brain,
        },
    ]

    // Common menu items for all users
    const commonItems = [
        {
            title: dict.navigation.sidebar.recentActivities,
            url: `/${locale}/recent-activities`,
            icon: Activity,
        },
        {
            title: dict.navigation.sidebar.documents,
            url: `/${locale}/documents`,
            icon: File,
        },
        // // Only show Animal Analysis for admins
        // ...(user.role === 'ADMIN' ? [{
        //     title: dict.navigation.sidebar.newAnalyseAnimal,
        //     url: `/${locale}/animal-analysis`,
        //     icon: Cat,
        // }] : []),
        {
            title: dict.navigation.sidebar.analysis,
            url: `/${locale}/analysis`,
            icon: BarChart,
        },
        /*
        {
            title: dict.navigation.sidebar.connectedObjects,
            url: `/${locale}/connected-objects`,
            icon: LinkIcon,
        },
        {
            title: dict.navigation.sidebar.personalityTests,
            url: `/${locale}/personality-tests`,
            icon: Brain,
        },
        
        {
            title: dict.navigation.sidebar.radiography,
            url: `/${locale}/radiography`,
            icon: Radio,
        },
        {
            title: dict.navigation.sidebar.healthChatbot,
            url: `/${locale}/health-chatbot`,
            icon: MessageCircle,
        },
        */
    ]

    // Explicitly type premiumItems to match commonItems
    const premiumItems: typeof commonItems = [
        /*
        {
            title: dict.navigation.sidebar.shop,
            url: `/${locale}/shop`,
            icon: ShoppingBag,
        },
        {
            title: dict.navigation.sidebar.teleconsultation,
            url: `/${locale}/teleconsultation`,
            icon: Video,
        },
        {
            title: dict.navigation.sidebar.virtualCoach,
            url: `/${locale}/virtual-coach`,
            icon: Brain,
        },
        {
            title: dict.navigation.sidebar.premium,
            url: `/${locale}/premium`,
            icon: Crown,
        },
        */
    ]

    const isLinkActive = (url: string) => {
        return pathname?.startsWith(url) ?? false;
    };

    return (
        <Sidebar collapsible="icon" className="h-[calc(100dvh-4rem)] mt-auto">
            <SidebarHeader>
                <SidebarTrigger className="w-full bg-sidebar" />
                <Separator className="my-2" />
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {/* Admin section - Moved to top */}
                            {user.role === 'ADMIN' && (
                                <>
                                    {adminItems.map((item) => (
                                        <SidebarMenuItem key={item.title}>
                                            <SidebarMenuButton asChild>
                                                <Link
                                                    href={item.url}
                                                    className={cn(
                                                        isLinkActive(item.url) && "bg-accent text-accent-foreground"
                                                    )}
                                                >
                                                    <item.icon />
                                                    <span>{item.title}</span>
                                                </Link>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    ))}
                                    <Separator className="my-2" />
                                </>
                            )}

                            {/* Regular menu items */}
                            {commonItems.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton asChild>
                                        <Link
                                            href={item.url}
                                            className={cn(
                                                isLinkActive(item.url) && "bg-accent text-accent-foreground"
                                            )}
                                        >
                                            <item.icon />
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}

                            {premiumItems.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton asChild>
                                        <Link href={item.url}>
                                            <item.icon className="h-4 w-4" />
                                            {item.title}
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter>

            </SidebarFooter>
        </Sidebar>
    )
}
