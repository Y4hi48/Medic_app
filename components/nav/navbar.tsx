'use client';

import Image from "next/image";
import AppIcon from "../../public/images/logo.png";
import { SiteConfig } from "@/lib/site-config";
import Link from "next/link";
import { useLanguage } from "@/lib/lang/language-provider";
import { ThemeToggle } from "@/lib/theme/theme-toggle";
// import { Button } from "../ui/button";
// import { Dictionary } from "@/types/dictionary";
import { LocaleSwitcher } from "../utils/locale-switcher";

// export default function Navbar({ dict }: { dict: Dictionary }) {
export default function Navbar() {
    const { locale } = useLanguage();

    return (
        <div className="z-50 fixed top-0 left-0 w-full flex justify-between items-center p-4 border-b">
            <div className="max-w-4xl mx-auto w-full flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <Image src={AppIcon} alt="app logo" width={32} priority className="dark:bg-white rounded-md" />
                    <Link href={`/${locale}`} className="text-base font-bold">
                        {SiteConfig.title}
                    </Link>
                </div>
                <div className="flex items-center gap-2">
                    {/* <Link href={`/${locale}/launch-analysis`}>
                        <Button variant="outline">
                            {dict.navigation.aiAnalysis}
                        </Button>
                    </Link> */}
                    <ThemeToggle />
                    <LocaleSwitcher />
                </div>
            </div>
        </div>
    );
}