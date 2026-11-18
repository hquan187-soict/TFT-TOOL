'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  Language,
  TranslationKey,
  getTranslation,
} from '@/lib/i18n';

export type Theme = 'dark' | 'light';
export type FontScale = 'sm' | 'md' | 'lg';
export type FontFamily = 'be-vietnam-pro' | 'plus-jakarta-sans' | 'jetbrains-mono';

export interface PreferencesState {
  theme: Theme;
  fontScale: FontScale;
  fontFamily: FontFamily;
  language: Language;
}

export interface PreferencesContextValue extends PreferencesState {
  setTheme: (theme: Theme) => void;
  setFontScale: (scale: FontScale) => void;
  setFontFamily: (family: FontFamily) => void;
  setLanguage: (lang: Language) => void;
  toggleTheme: () => void;
  toggleLanguage: () => void;
  resetPreferences: () => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  isMounted: boolean;
}

const STORAGE_KEY = 'tft_user_preferences';

const DEFAULT_PREFERENCES: PreferencesState = {
  theme: 'dark',
  fontScale: 'md',
  fontFamily: 'be-vietnam-pro',
  language: 'vi',
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function applyDocumentAttributes(state: PreferencesState) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  // Theme
  root.setAttribute('data-theme', state.theme);
  if (state.theme === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
  } else {
    root.classList.add('light');
    root.classList.remove('dark');
  }

  // Font Scale
  root.setAttribute('data-font-scale', state.fontScale);

  // Font Family
  root.setAttribute('data-font-family', state.fontFamily);

  // Language
  root.setAttribute('lang', state.language);
}

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [preferences, setPreferences] = useState<PreferencesState>(DEFAULT_PREFERENCES);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // Rehydrate preferences from localStorage or existing DOM attributes on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const resolved: PreferencesState = {
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          fontScale: ['sm', 'md', 'lg'].includes(parsed.fontScale)
            ? parsed.fontScale
            : 'md',
          fontFamily: [
            'be-vietnam-pro',
            'plus-jakarta-sans',
            'jetbrains-mono',
          ].includes(parsed.fontFamily)
            ? parsed.fontFamily
            : 'be-vietnam-pro',
          language: parsed.language === 'en' ? 'en' : 'vi',
        };
        setPreferences(resolved);
        applyDocumentAttributes(resolved);
      } else {
        // Apply defaults to DOM if nothing in storage
        applyDocumentAttributes(DEFAULT_PREFERENCES);
      }
    } catch {
      applyDocumentAttributes(DEFAULT_PREFERENCES);
    }
    setIsMounted(true);
  }, []);

  // Update a single preference field and persist
  const updatePreference = useCallback(
    <K extends keyof PreferencesState>(key: K, value: PreferencesState[K]) => {
      setPreferences((prev) => {
        const next = { ...prev, [key]: value };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota error
        }
        applyDocumentAttributes(next);
        return next;
      });
    },
    []
  );

  const setTheme = useCallback(
    (theme: Theme) => updatePreference('theme', theme),
    [updatePreference]
  );

  const setFontScale = useCallback(
    (scale: FontScale) => updatePreference('fontScale', scale),
    [updatePreference]
  );

  const setFontFamily = useCallback(
    (family: FontFamily) => updatePreference('fontFamily', family),
    [updatePreference]
  );

  const setLanguage = useCallback(
    (lang: Language) => updatePreference('language', lang),
    [updatePreference]
  );

  const toggleTheme = useCallback(() => {
    setTheme(preferences.theme === 'dark' ? 'light' : 'dark');
  }, [preferences.theme, setTheme]);

  const toggleLanguage = useCallback(() => {
    setLanguage(preferences.language === 'vi' ? 'en' : 'vi');
  }, [preferences.language, setLanguage]);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PREFERENCES));
    } catch {
      // ignore
    }
    applyDocumentAttributes(DEFAULT_PREFERENCES);
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) => {
      return getTranslation(preferences.language, key, params);
    },
    [preferences.language]
  );

  const contextValue = useMemo<PreferencesContextValue>(
    () => ({
      ...preferences,
      setTheme,
      setFontScale,
      setFontFamily,
      setLanguage,
      toggleTheme,
      toggleLanguage,
      resetPreferences,
      t,
      isMounted,
    }),
    [
      preferences,
      setTheme,
      setFontScale,
      setFontFamily,
      setLanguage,
      toggleTheme,
      toggleLanguage,
      resetPreferences,
      t,
      isMounted,
    ]
  );

  return (
    <PreferencesContext.Provider value={contextValue}>
      {children}
    </PreferencesContext.Provider>
  );
};

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return context;
}
