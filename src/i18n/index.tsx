import React, {createContext, useContext, useEffect, useState} from 'react';
import en from './en.json';
import am from './am.json';

export type Locale = 'en' | 'am';

type NestedRecord = {
  [key: string]: string | string[] | NestedRecord;
};

const dictionaries: Record<Locale, NestedRecord> = {
  en: en as NestedRecord,
  am: am as NestedRecord,
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  tArray: (key: string) => string[];
}

const I18nContext = createContext<I18nContextValue | null>(null);

function resolveKey(dict: NestedRecord, key: string): string | string[] | undefined {
  const parts = key.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  if (typeof current === 'string' || Array.isArray(current)) {
    return current;
  }
  return undefined;
}

export const I18nProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [locale, setLocale] = useState<Locale>('en');

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = (key: string, params?: Record<string, string | number>): string => {
    const val = resolveKey(dictionaries[locale], key) ?? resolveKey(dictionaries.en, key);
    if (typeof val !== 'string') {
      return key;
    }
    if (!params) return val;
    return Object.entries(params).reduce(
      (acc, [paramKey, paramVal]) => acc.replaceAll(`{${paramKey}}`, String(paramVal)),
      val,
    );
  };

  const tArray = (key: string): string[] => {
    const val = resolveKey(dictionaries[locale], key) ?? resolveKey(dictionaries.en, key);
    return Array.isArray(val) ? val : [];
  };

  return (
    <I18nContext.Provider value={{locale, setLocale, t, tArray}}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
