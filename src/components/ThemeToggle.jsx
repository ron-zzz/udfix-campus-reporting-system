import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';

export default function ThemeToggle({ inverted = false }) {
  const { theme, toggleTheme } = useTheme();
  const action = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  const Icon = theme === 'dark' ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={action}
      aria-pressed={theme === 'dark'}
      title={action}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
        inverted
          ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
          : 'border-border bg-bg-card text-ink hover:bg-bg-soft'
      }`}
    >
      <Icon size={18} className="transition-transform duration-300" />
    </button>
  );
}