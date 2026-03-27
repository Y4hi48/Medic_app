'use client';

import Image from "next/image";
import AppIcon from "../../public/images/logo.png";
import { SiteConfig } from "@/lib/site-config";
import Link from "next/link";
import { useLanguage } from "@/lib/lang/language-provider";
import { DropdownMenu, DropdownMenuSeparator, DropdownMenuItem, DropdownMenuContent, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { ChevronUp, Globe, LogOut, Moon, Sun, User2 } from "lucide-react";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { Dictionary } from "@/types/dictionary";
import { getLocaleFullName, locales } from "@/lib/lang/i18n";
import { Session } from "next-auth";
import { useServerConfig } from "@/lib/server-config-provider";
import { Button } from "../ui/button";

interface SessionNavbarProps {
    user: Session['user']
    dict: Dictionary
}

export default function SessionNavbar({ user, dict }: SessionNavbarProps) {
    const { locale, setLocale } = useLanguage();
    const { setTheme } = useTheme();

    return (
        <div className="z-50 fixed top-0 left-0 w-full flex justify-between items-center p-4 border-b h-16 bg-sidebar">
            <div className="mx-auto w-full flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <Image src={AppIcon} alt="app logo" width={32} priority className="dark:bg-white rounded-md" />
                    <Link href={`/${locale}`} className="text-base font-bold">
                        {SiteConfig.title}
                    </Link>
                </div>
                <div className="flex items-center gap-4">
                    <ServerConfigToggle user={user} />
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <div className="w-full flex items-center gap-3 py-2 cursor-pointer">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary">
                                    <span className="text-sm font-medium text-primary-foreground">
                                        {user.name?.charAt(0).toUpperCase() ?? "U"}
                                    </span>
                                </div>
                                <div className="flex flex-col items-start">
                                    <span className="text-sm font-medium">{user.name ?? user.email}</span>
                                    <span className="text-xs text-muted-foreground">{user.email ?? ""}</span>
                                </div>
                                <ChevronUp className="ml-auto h-4 w-4" />
                            </div>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            side="top"
                            align="start"
                            className="w-56 p-1.5 bg-popover text-popover-foreground"
                        >
                            <DropdownMenuItem className="flex items-center gap-2 px-2 py-1.5 text-sm" asChild>
                                <Link href={`/${locale}/account`}>
                                    <User2 className="h-4 w-4" />
                                    <span>{dict.navigation.sidebar.account}</span>
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSub>
                                <DropdownMenuSubTrigger className="flex items-center gap-2 px-2 py-1.5 text-sm">
                                    <Moon className="h-4 w-4" />
                                    <span>{dict.navigation.sidebar.theme}</span>
                                </DropdownMenuSubTrigger>
                                <DropdownMenuSubContent className="p-1.5">
                                    <DropdownMenuItem
                                        className="flex items-center gap-2 px-2 py-1.5 text-sm"
                                        onClick={() => setTheme("light")}
                                    >
                                        <Sun className="h-4 w-4" />
                                        <span>{dict.navigation.sidebar.light}</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        className="flex items-center gap-2 px-2 py-1.5 text-sm"
                                        onClick={() => setTheme("dark")}
                                    >
                                        <Moon className="h-4 w-4" />
                                        <span>{dict.navigation.sidebar.dark}</span>
                                    </DropdownMenuItem>
                                </DropdownMenuSubContent>
                            </DropdownMenuSub>
                            <DropdownMenuSub>
                                <DropdownMenuSubTrigger className="flex items-center gap-2 px-2 py-1.5 text-sm">
                                    <Globe className="h-4 w-4" />
                                    <span>{dict.navigation.sidebar.language}</span>
                                </DropdownMenuSubTrigger>
                                <DropdownMenuSubContent className="p-1.5">
                                    {locales.map((locale) => (
                                        <DropdownMenuItem
                                            key={locale}
                                            className="flex items-center gap-2 px-2 py-1.5 text-sm"
                                            onClick={() => setLocale(locale)}
                                        >
                                            <span>{getLocaleFullName(locale)}</span>
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuSubContent>
                            </DropdownMenuSub>
                            <DropdownMenuSeparator className="my-1" />
                            <DropdownMenuItem className="flex items-center gap-2 px-2 py-1.5 text-sm" onClick={() => signOut()}>
                                <LogOut className="h-4 w-4" />
                                <span>{dict.navigation.signout}</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </div>
    );
}

function ServerConfigToggle({ user }: { user: Session['user'] }) {
    const { serverConfig, setServerConfig, isLoading } = useServerConfig();

    if (process.env.NEXT_PUBLIC_SERVER_TYPE !== 'DEV' && process.env.NEXT_PUBLIC_SERVER_TYPE !== 'DEMO') {
        return null;
    }

    // Only show for admin users
    if (user.role !== 'ADMIN') {
        return null;
    }

    if (isLoading) {
        return (
            <div className="flex items-center gap-1 rounded-lg bg-background p-0.5">
                <div className="px-3 py-1 text-sm text-muted-foreground">
                    Loading...
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-1 rounded-lg bg-background p-0.5">
            <Button
                variant={serverConfig === 'EU' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setServerConfig('EU')}
                className="px-3 py-1 text-sm"
                disabled={isLoading}
            >
                EU
            </Button>
            <Button
                variant={serverConfig === 'US' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setServerConfig('US')}
                className="px-3 py-1 text-sm"
                disabled={isLoading}
            >
                US
            </Button>
        </div>
    );
}