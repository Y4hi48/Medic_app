export type ValidLocale =
  | 'fr-fr'
  | 'en-us'
  | 'en-gb'
  | 'es-es'
  | 'it-it'
  | 'pt-pt';

export const defaultLocale: ValidLocale =
  process.env.NEXT_PUBLIC_APP_SERVER_CONFIG === 'US' ? 'en-us' : 'fr-fr';

// Map for handling legacy locale formats (e.g. 'fr' -> 'fr-fr')
export const getLegacyLocaleMap = (): Record<string, ValidLocale> => {
  const map: Record<string, ValidLocale> = {};
  locales.forEach((locale) => {
    const language = locale.split('-')[0];
    // Only add if not already mapped (ensures 'en' maps to 'en-us' not 'en-gb')
    if (!map[language]) {
      map[language] = locale;
    }
  });
  return map;
};

export const locales: ValidLocale[] = [
  'fr-fr',
  'en-us',
  'en-gb',
  'es-es',
  'it-it',
  'pt-pt',
];

// Helper function to get language from locale
export const getLanguageFromLocale = (locale: ValidLocale): string => {
  return locale.split('-')[0];
};

// Get full name of locale for display
export const getLocaleFullName = (locale: ValidLocale): string => {
  const localeNames: Record<ValidLocale, string> = {
    'fr-fr': 'Français (FR)',
    'en-us': 'English (US)',
    'en-gb': 'English (GB)',
    'es-es': 'Español (ES)',
    'it-it': 'Italiano (IT)',
    'pt-pt': 'Português (PT)',
  };
  return localeNames[locale] || locale;
};

export const getLocaleFromPathname = (pathname: string): ValidLocale => {
  const locale = pathname?.split('/')[1] as ValidLocale;
  return locales.includes(locale) ? locale : defaultLocale;
};

// Get alternate links for SEO
export const getAlternateLinks = (pathname: string) => {
  const segments = pathname?.split('/');
  const currentLocale = segments?.[1];
  const alternates = locales.filter((locale) => locale !== currentLocale);
  return alternates.map((locale) => {
    const newSegments = [...segments];
    newSegments[1] = locale;
    return newSegments.join('/');
  });
};
