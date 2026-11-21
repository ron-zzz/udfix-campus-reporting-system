import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export const TOGGLE_VARIANTS = {
  outline: 'border border-border bg-bg-card text-ink hover:bg-bg-soft',
  inverted: 'border border-white/25 bg-white/10 text-white hover:bg-white/20',
  ghost: 'text-muted hover:bg-bg-soft hover:text-ink',
};

export default function ThemeToggle({ variant = 'outline' }) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const isDark = theme === 'dark';
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={t('darkMode')}
      aria-pressed={isDark}
      title={isDark ? t('switchToLightMode') : t('switchToDarkMode')}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${TOGGLE_VARIANTS[variant]}`}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}
