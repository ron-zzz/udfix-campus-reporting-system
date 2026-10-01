import React, { createContext, useContext, useEffect } from 'react';
import { saveJSON } from '../lib/storage';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const theme = 'light';

  useEffect(() => {
    saveJSON('theme', theme);
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light');
    document.documentElement.classList.remove('theme-dark');
  }, []);

  return <ThemeContext.Provider value={{ theme, setTheme: () => {}, toggleTheme: () => {} }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
