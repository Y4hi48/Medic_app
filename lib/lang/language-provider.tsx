'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ValidLocale, defaultLocale, locales } from './i18n';
import Cookies from 'js-cookie';

type LanguageProviderProps = {
    children: React.ReactNode;
};

type LanguageProviderState = {
    locale: ValidLocale;
    setLocale: (locale: ValidLocale) => void;
    isLoading: boolean;
};

const LanguageContext = createContext<LanguageProviderState | undefined>(
    undefined
);

export function LanguageProvider({ children }: LanguageProviderProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [isLoading, setIsLoading] = useState(true);

    // Initialize from URL first, then localStorage
    const [locale, setLocaleState] = useState<ValidLocale>(defaultLocale);

    useEffect(() => {
        const initializeLocale = async () => {
            if (!pathname) {
                setIsLoading(false); // Ensure loading state is updated if pathname is not available
                return;
            }

            // If URL has a valid locale, use it
            const segments = pathname?.split('/');
            const urlLocale = segments?.[1] as ValidLocale;
            if (locales.includes(urlLocale)) {
                setLocaleState(urlLocale);
                // localStorage.setItem('locale', urlLocale); // Middleware will be source of truth, localStorage less critical for setting
                Cookies.set('locale', urlLocale); // Cookie can be for user preference if switcher was enabled
                setIsLoading(false);
                return;
            }

            // Check localStorage next (might be from a previous session if middleware wasn't active)
            const savedLocale = localStorage.getItem('locale') as ValidLocale;
            if (savedLocale && locales.includes(savedLocale)) {
                setLocaleState(savedLocale);
                Cookies.set('locale', savedLocale);
                // If localStorage locale doesn't match URL structure (e.g. no locale prefix),
                // middleware should handle redirection. For now, just set state.
                setIsLoading(false);
                return;
            }

            // If no locale in URL or localStorage, use the hardcoded default.
            // The middleware will soon be responsible for redirecting to the correct default path.
            setLocaleState(defaultLocale);
            Cookies.set('locale', defaultLocale);
            setIsLoading(false);
        };

        initializeLocale();
    }, [pathname]); // Removed detectedCountry, isLoadingGeo

    const setLocale = (newLocale: ValidLocale) => {
        if (!locales.includes(newLocale) || !pathname) return;

        // This function's utility is diminished as middleware will enforce the locale.
        // Keeping it for now, but it won't be able to override middleware redirects.
        setLocaleState(newLocale);
        localStorage.setItem('locale', newLocale);
        Cookies.set('locale', newLocale);

        const segments = pathname?.split('/');
        if (segments.length > 1 && locales.includes(segments[1] as ValidLocale)) {
            segments[1] = newLocale;
            router.push(segments.join('/'));
        } else {
            // If path doesn't have a locale, or an invalid one,
            // pushing `/${newLocale}${pathname}` might be more robust.
            // However, middleware should handle this better.
            router.push(`/${newLocale}${pathname === '/' ? '' : pathname}`);
        }
    };

    return (
        <LanguageContext.Provider value={{ locale, setLocale, isLoading }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}
