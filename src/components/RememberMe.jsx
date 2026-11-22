import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { getRememberMe, hasRememberChoice } from '../lib/supabase';

// Starts from the person's last choice; unchecked the first time (safer on shared computers).
export const initialRememberMe = () => (hasRememberChoice() ? getRememberMe() : false);

export default function RememberMe({ checked, onChange }) {
  const { t } = useLanguage();
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-border accent-brand-600"
      />
      <span className="font-medium">{t('rememberMe')}</span>
    </label>
  );
}
