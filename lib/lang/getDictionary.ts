import type { ValidLocale } from './i18n';
import { getLanguageFromLocale } from './i18n';
import type { Dictionary } from '@/types/dictionary';

type DictionaryLanguage = 'en' | 'fr' | 'it' | 'es' | 'pt';

const dictionaries = {
  en: async () => {
    const dict = await import('./dictionaries/en.json');
    return dict.default as Dictionary;
  },
  fr: async () => {
    const dict = await import('./dictionaries/fr.json');
    return dict.default as Dictionary;
  },
  it: async () => {
    const dict = await import('./dictionaries/it.json');
    return dict.default as Dictionary;
  },
  es: async () => {
    const dict = await import('./dictionaries/es.json');
    return dict.default as Dictionary;
  },
  pt: async () => {
    const dict = await import('./dictionaries/pt.json');
    return dict.default as Dictionary;
  },
} as const;

export const getDictionary = async (
  locale: ValidLocale
): Promise<Dictionary> => {
  const language = getLanguageFromLocale(locale) as DictionaryLanguage;
  const dictionary = await dictionaries[language]();
  return dictionary;
};
