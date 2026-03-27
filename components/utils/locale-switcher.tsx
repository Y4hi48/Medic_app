'use client';

import { useLanguage } from '@/lib/lang/language-provider';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    getLocaleFullName,
    locales,
} from '@/lib/lang/i18n';
import { Languages } from 'lucide-react';

export function LocaleSwitcher() {
    const { locale, setLocale, isLoading } = useLanguage();

    if (isLoading) {
        return (
            <button className="rounded-md p-2 hover:bg-accent hover:text-accent-foreground">
                <div className="h-5 w-5 animate-pulse bg-muted rounded" />
            </button>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="rounded-md p-2 hover:bg-accent hover:text-accent-foreground">
                    <Languages className="w-4 h-4" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="space-y-1">
                {locales.map((localeOption) => (
                    <DropdownMenuItem
                        key={localeOption}
                        className={`${locale === localeOption ? 'bg-accent' : ''} cursor-pointer flex items-center gap-2`}
                        onClick={() => {
                            if (locale !== localeOption) {
                                setLocale(localeOption);
                            }
                        }}
                    >
                        <span>{getLocaleFullName(localeOption)}</span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
