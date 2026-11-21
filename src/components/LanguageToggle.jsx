import React from 'react';
import { Languages } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { LANGUAGES } from '../lib/mockData';
import { TOGGLE_VARIANTS } from './ThemeToggle.jsx';

// Switches between English and Filipino from any screen (previously only possible in Profile).
export default function LanguageToggle({ variant = 'outline' }) {
  const { lang, setLang, t } = useLanguage();
  const next = LANGUAGES.find((language) => language.code !== lang) || LANGUAGES[0];
  const action = t('switchLanguage', { language: next.label });

  return (
    <button
      type="button"
      onClick={() => setLang(next.code)}
      aria-label={action}
      title={action}
      className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-2.5 transition-colors ${TOGGLE_VARIANTS[variant]}`}
    >
      <Languages size={16} aria-hidden="true" />
      <span className="text-xs font-semibold uppercase" aria-hidden="true">{lang === 'fil' ? 'FIL' : 'EN'}</span>
    </button>
  );
}
