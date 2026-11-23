import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from '../lib/storage';

const ThemeContext = createContext(null);

// index.html applies the class before the first paint; this mirrors the same rule:
// light by default, dark only once someone picks it with the theme toggle.
function initialTheme() {
  return loadJSON('theme', null) === 'dark' ? 'dark' : 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const setTheme = (value) => {
    saveJSON('theme', value);
    setThemeState(value);
  };

  const toggleTheme = () => {
    document.documentElement.classList.add('theme-transition');
    setTheme(theme === 'dark' ? 'light' : 'dark');
    window.setTimeout(() => document.documentElement.classList.remove('theme-transition'), 260);
  };

  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
