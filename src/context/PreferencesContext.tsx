'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  Language,
  TranslationKey,
  getTranslation,
} from '@/lib/i18n';
import { syncOptionalFontLink } from '@/lib/fonts';

export type Theme = 'dark' | 'light';
export type FontScale = 'sm' | 'md' | 'lg';
export type FontFamily = 'tactical-hud' | 'be-vietnam-pro' | 'plus-jakarta-sans' | 'jetbrains-mono';
export type SurfaceClarity = 'solid' | 'frosted' | 'translucent';

export interface PreferencesState {
  theme: Theme;
  fontScale: FontScale;
  fontFamily: FontFamily;
  language: Language;
  leftWingOpen: boolean;
  rightWingOpen: boolean;
  starfieldEnabled: boolean;
  surfaceClarity: SurfaceClarity;
}

export interface PreferencesContextValue extends PreferencesState {
  setTheme: (theme: Theme) => void;
  setFontScale: (scale: FontScale) => void;
  setFontFamily: (family: FontFamily) => void;
  setLanguage: (lang: Language) => void;
  setLeftWingOpen: (open: boolean) => void;
  setRightWingOpen: (open: boolean) => void;
  setStarfieldEnabled: (enabled: boolean) => void;
  setSurfaceClarity: (clarity: SurfaceClarity) => void;
  toggleTheme: () => void;
  toggleLanguage: () => void;
  toggleLeftWing: () => void;
  toggleRightWing: () => void;
  toggleStarfield: () => void;
  resetPreferences: () => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  isMounted: boolean;
}

const STORAGE_KEY = 'tft_user_preferences';

const DEFAULT_PREFERENCES: PreferencesState = {
  theme: 'dark',
  fontScale: 'md',
  fontFamily: 'tactical-hud',
  language: 'vi',
  leftWingOpen: false,
  rightWingOpen: false,
  starfieldEnabled: false,
  surfaceClarity: 'solid',
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function persistPreferences(next: PreferencesState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota error
  }
}

function applyDocumentAttributes(state: PreferencesState): void {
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
  syncOptionalFontLink(state.fontFamily);

  // Starfield
  root.setAttribute('data-starfield', state.starfieldEnabled ? 'on' : 'off');

  // Surface Clarity (glass transparency)
  root.setAttribute('data-surface-clarity', state.surfaceClarity);
}

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [preferences, setPreferences] = useState<PreferencesState>(DEFAULT_PREFERENCES);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useLayoutEffect(() => {
    document.documentElement.lang = preferences.language;
  }, [preferences.language]);

  // Rehydrate preferences from localStorage or existing DOM attributes on mount
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const defaultStarfield = !prefersReducedMotion;

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Record<keyof PreferencesState, unknown>>;
        const resolved: PreferencesState = {
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          fontScale:
            parsed.fontScale === 'sm' || parsed.fontScale === 'md' || parsed.fontScale === 'lg'
              ? parsed.fontScale
              : 'md',
          fontFamily:
            parsed.fontFamily === 'tactical-hud' ||
            parsed.fontFamily === 'be-vietnam-pro' ||
            parsed.fontFamily === 'plus-jakarta-sans' ||
            parsed.fontFamily === 'jetbrains-mono'
              ? parsed.fontFamily
              : 'tactical-hud',
          language: parsed.language === 'en' ? 'en' : 'vi',
          leftWingOpen: typeof parsed.leftWingOpen === 'boolean' ? parsed.leftWingOpen : true,
          rightWingOpen: typeof parsed.rightWingOpen === 'boolean' ? parsed.rightWingOpen : true,
          starfieldEnabled:
            typeof parsed.starfieldEnabled === 'boolean'
              ? parsed.starfieldEnabled
              : defaultStarfield,
          surfaceClarity:
            parsed.surfaceClarity === 'solid' ||
            parsed.surfaceClarity === 'frosted' ||
            parsed.surfaceClarity === 'translucent'
              ? parsed.surfaceClarity
              : 'frosted',
        };
        setPreferences(resolved);
        applyDocumentAttributes(resolved);
      } else {
        const initial: PreferencesState = {
          ...DEFAULT_PREFERENCES,
          starfieldEnabled: defaultStarfield,
        };
        if (!defaultStarfield) {
          setPreferences(initial);
        }
        applyDocumentAttributes(initial);
      }
    } catch {
      const fallback: PreferencesState = {
        ...DEFAULT_PREFERENCES,
        starfieldEnabled: defaultStarfield,
      };
      if (!defaultStarfield) {
        setPreferences(fallback);
      }
      applyDocumentAttributes(fallback);
    }
    setIsMounted(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      try {
        const parsed = event.newValue
          ? (JSON.parse(event.newValue) as Partial<Record<keyof PreferencesState, unknown>>)
          : {};
        const next: PreferencesState = {
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          fontScale:
            parsed.fontScale === 'sm' || parsed.fontScale === 'md' || parsed.fontScale === 'lg'
              ? parsed.fontScale
              : 'md',
          fontFamily:
            parsed.fontFamily === 'tactical-hud' ||
            parsed.fontFamily === 'be-vietnam-pro' ||
            parsed.fontFamily === 'plus-jakarta-sans' ||
            parsed.fontFamily === 'jetbrains-mono'
              ? parsed.fontFamily
              : 'tactical-hud',
          language: parsed.language === 'en' ? 'en' : 'vi',
          leftWingOpen: typeof parsed.leftWingOpen === 'boolean' ? parsed.leftWingOpen : true,
          rightWingOpen: typeof parsed.rightWingOpen === 'boolean' ? parsed.rightWingOpen : true,
          starfieldEnabled:
            typeof parsed.starfieldEnabled === 'boolean'
              ? parsed.starfieldEnabled
              : defaultStarfield,
          surfaceClarity:
            parsed.surfaceClarity === 'solid' ||
            parsed.surfaceClarity === 'frosted' ||
            parsed.surfaceClarity === 'translucent'
              ? parsed.surfaceClarity
              : 'frosted',
        };
        setPreferences(next);
        applyDocumentAttributes(next);
      } catch {
        // Ignore malformed cross-tab payload
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Update a single preference field and persist
  const updatePreference = useCallback(
    <K extends keyof PreferencesState>(key: K, value: PreferencesState[K]) => {
      setPreferences((prev) => {
        const next: PreferencesState = { ...prev, [key]: value };
        persistPreferences(next);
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

  const setLeftWingOpen = useCallback(
    (open: boolean) => updatePreference('leftWingOpen', open),
    [updatePreference]
  );

  const setRightWingOpen = useCallback(
    (open: boolean) => updatePreference('rightWingOpen', open),
    [updatePreference]
  );

  const setStarfieldEnabled = useCallback(
    (enabled: boolean) => updatePreference('starfieldEnabled', enabled),
    [updatePreference]
  );

  const setSurfaceClarity = useCallback(
    (clarity: SurfaceClarity) => updatePreference('surfaceClarity', clarity),
    [updatePreference]
  );

  const toggleTheme = useCallback(() => {
    setPreferences((prev) => {
      const next: PreferencesState = {
        ...prev,
        theme: prev.theme === 'dark' ? 'light' : 'dark',
      };
      persistPreferences(next);
      applyDocumentAttributes(next);
      return next;
    });
  }, []);

  const toggleLanguage = useCallback(() => {
    setPreferences((prev) => {
      const next: PreferencesState = {
        ...prev,
        language: prev.language === 'vi' ? 'en' : 'vi',
      };
      persistPreferences(next);
      applyDocumentAttributes(next);
      return next;
    });
  }, []);

  const toggleLeftWing = useCallback(() => {
    setPreferences((prev) => {
      const next: PreferencesState = {
        ...prev,
        leftWingOpen: !prev.leftWingOpen,
      };
      persistPreferences(next);
      return next;
    });
  }, []);

  const toggleRightWing = useCallback(() => {
    setPreferences((prev) => {
      const next: PreferencesState = {
        ...prev,
        rightWingOpen: !prev.rightWingOpen,
      };
      persistPreferences(next);
      return next;
    });
  }, []);

  const toggleStarfield = useCallback(() => {
    setPreferences((prev) => {
      const next: PreferencesState = {
        ...prev,
        starfieldEnabled: !prev.starfieldEnabled,
      };
      persistPreferences(next);
      applyDocumentAttributes(next);
      return next;
    });
  }, []);

  const resetPreferences = useCallback(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const resetState: PreferencesState = prefersReducedMotion
      ? { ...DEFAULT_PREFERENCES, starfieldEnabled: false }
      : DEFAULT_PREFERENCES;
    setPreferences(resetState);
    persistPreferences(resetState);
    applyDocumentAttributes(resetState);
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
      setLeftWingOpen,
      setRightWingOpen,
      setStarfieldEnabled,
      setSurfaceClarity,
      toggleTheme,
      toggleLanguage,
      toggleLeftWing,
      toggleRightWing,
      toggleStarfield,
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
      setLeftWingOpen,
      setRightWingOpen,
      setStarfieldEnabled,
      setSurfaceClarity,
      toggleTheme,
      toggleLanguage,
      toggleLeftWing,
      toggleRightWing,
      toggleStarfield,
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
