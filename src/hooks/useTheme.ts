import { useEffect, useState } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'apexdex-theme';

function getInitialPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'system';
}

function resolveIsDark(pref: ThemePreference): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  if (typeof window !== 'undefined') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(getInitialPreference);
  const [isDark, setIsDark] = useState<boolean>(() => resolveIsDark(getInitialPreference()));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // ignore
    }

    const apply = () => {
      const dark = resolveIsDark(preference);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
    };

    apply();

    if (preference === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => apply();
      media.addEventListener('change', handler);
      return () => media.removeEventListener('change', handler);
    }
  }, [preference]);

  const cycleTheme = () => {
    setPreference((curr) => {
      if (curr === 'system') return isDark ? 'light' : 'dark';
      if (curr === 'light') return 'dark';
      return 'light';
    });
  };

  return { preference, setPreference, isDark, cycleTheme };
}
