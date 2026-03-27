import { Dictionary } from '@/types/dictionary';

type Option = {
  id: string;
  key: string;
};

type SavedValue = {
  [key: string]: string;
};

type NestedRecord = Record<string, Record<string, unknown> | string>;

export function findMatchingOption<T extends Option>(
  options: T[],
  savedValue: SavedValue | undefined,
  dictionaryPath: string,
  dict: Dictionary | undefined,
  fallbackId: string = 'other'
): T | undefined {
  // If no saved value, return undefined
  if (!savedValue) return undefined;

  // Try to find a matching option by comparing translations
  const savedTranslations = Object.values(savedValue);
  const matchingOption = options.find((opt) => {
    const translation = dictionaryPath
      .split('.')
      .reduce<NestedRecord>(
        (obj, key) => (obj as NestedRecord)?.[key] as NestedRecord,
        dict as unknown as NestedRecord
      )?.[opt.key] as string;
    return savedTranslations.includes(translation);
  });

  // If no match found but we have saved data, return the fallback option
  if (!matchingOption && Object.keys(savedValue).length > 0) {
    return options.find((opt) => opt.id === fallbackId);
  }

  return matchingOption;
}
