import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="fixed top-4 right-4 z-[200] flex h-11 w-11 items-center justify-center rounded-full border border-stone-400/60 bg-stone-50 text-stone-800 shadow-md shadow-stone-900/10 transition-all hover:bg-stone-100 active:scale-95 dark:border-slate-600 dark:bg-slate-800 dark:text-amber-200 dark:shadow-slate-950/50 dark:hover:bg-slate-700"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? <Sun size={20} strokeWidth={2.25} /> : <Moon size={20} strokeWidth={2.25} />}
    </button>
  );
}
