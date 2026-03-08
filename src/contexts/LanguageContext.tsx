'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

// ─── Supported languages ──────────────────────────────────────────────────────

export type SupportedLanguage = 'pt-BR' | 'en-US' | 'es-ES';

export const SUPPORTED_LANGUAGES: { code: SupportedLanguage; label: string; flag: string }[] = [
  { code: 'pt-BR', label: 'Português (BR)', flag: '🇧🇷' },
  { code: 'en-US', label: 'English (US)', flag: '🇺🇸' },
  { code: 'es-ES', label: 'Español', flag: '🇪🇸' },
];

// ─── Translation type (nested object) ────────────────────────────────────────

type TranslationDict = Record<string, Record<string, string>>;

// ─── Context type ─────────────────────────────────────────────────────────────

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  t: (key: string, fallback?: string) => string;
  isLoading: boolean;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'pt-BR',
  setLanguage: async () => {},
  t: (key: string) => key,
  isLoading: true,
});

export const useLanguage = () => useContext(LanguageContext);

// ─── Translation cache ────────────────────────────────────────────────────────

const translationCache: Partial<Record<SupportedLanguage, TranslationDict>> = {};

async function loadTranslations(lang: SupportedLanguage): Promise<TranslationDict> {
  if (translationCache[lang]) return translationCache[lang]!;
  try {
    const mod = await import(`@/locales/${lang}.json`);
    translationCache[lang] = mod.default as TranslationDict;
    return translationCache[lang]!;
  } catch {
    // Fallback to pt-BR
    if (lang !== 'pt-BR') return loadTranslations('pt-BR');
    return {};
  }
}

// ─── Detect browser language ──────────────────────────────────────────────────

function detectBrowserLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return 'pt-BR';
  const nav = navigator.language || (navigator as any).userLanguage || 'pt-BR';
  if (nav.startsWith('pt')) return 'pt-BR';
  if (nav.startsWith('es')) return 'es-ES';
  if (nav.startsWith('en')) return 'en-US';
  return 'pt-BR';
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [language, setLanguageState] = useState<SupportedLanguage>('pt-BR');
  const [translations, setTranslations] = useState<TranslationDict>({});
  const [isLoading, setIsLoading] = useState(true);

  // Load translations whenever language changes
  const applyLanguage = useCallback(async (lang: SupportedLanguage) => {
    const dict = await loadTranslations(lang);
    setTranslations(dict);
    setLanguageState(lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, []);

  // On mount: resolve language from profile → localStorage → browser
  useEffect(() => {
    let cancelled = false;

    const resolveLanguage = async () => {
      setIsLoading(true);
      let resolved: SupportedLanguage = 'pt-BR';

      if (user) {
        try {
          const supabase = createClient();
          const { data } = await supabase
            .from('profiles')
            .select('language')
            .eq('id', user.id)
            .single();
          if (data?.language && ['pt-BR', 'en-US', 'es-ES'].includes(data.language)) {
            resolved = data.language as SupportedLanguage;
          } else {
            resolved = detectBrowserLanguage();
          }
        } catch {
          resolved = detectBrowserLanguage();
        }
      } else {
        // Not logged in: use localStorage or browser
        const stored = localStorage.getItem('financeos_language') as SupportedLanguage | null;
        if (stored && ['pt-BR', 'en-US', 'es-ES'].includes(stored)) {
          resolved = stored;
        } else {
          resolved = detectBrowserLanguage();
        }
      }

      if (!cancelled) {
        await applyLanguage(resolved);
        setIsLoading(false);
      }
    };

    resolveLanguage();
    return () => { cancelled = true; };
  }, [user, applyLanguage]);

  // Change language: persist to Supabase + localStorage
  const setLanguage = useCallback(async (lang: SupportedLanguage) => {
    await applyLanguage(lang);
    localStorage.setItem('financeos_language', lang);

    if (user) {
      try {
        const supabase = createClient();
        await supabase
          .from('profiles')
          .update({ language: lang })
          .eq('id', user.id);
      } catch (err) {
        console.error('Failed to persist language to profile:', err);
      }
    }
  }, [user, applyLanguage]);

  // Translation function: supports "section.key" dot notation
  const t = useCallback((key: string, fallback?: string): string => {
    const parts = key.split('.');
    if (parts.length === 2) {
      const [section, k] = parts;
      return translations[section]?.[k] ?? fallback ?? key;
    }
    // Try flat lookup across all sections
    for (const section of Object.values(translations)) {
      if (typeof section === 'object' && key in section) {
        return (section as Record<string, string>)[key];
      }
    }
    return fallback ?? key;
  }, [translations]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isLoading }}>
      {children}
    </LanguageContext.Provider>
  );
};

export default LanguageProvider;
