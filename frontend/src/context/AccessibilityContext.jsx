import { createContext, useContext, useEffect, useState } from 'react';
import { translations } from '../i18n/translations.js';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'hi', label: 'हिंदी (Hindi)', short: 'हिं' },
  { code: 'ta', label: 'தமிழ் (Tamil)', short: 'தமி' },
  { code: 'bn', label: 'বাংলা (Bengali)', short: 'বাং' },
  { code: 'mr', label: 'मराठी (Marathi)', short: 'मरा' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)', short: 'ગુજ' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)', short: 'ਪੰ' },
];

const MIN_ZOOM = 80;
const MAX_ZOOM = 150;
const ZOOM_STEP = 10;

const AccessibilityContext = createContext(null);

export function AccessibilityProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem('esaral_lang');
    return SUPPORTED_LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
  });

  const [zoom, setZoom] = useState(() => {
    const saved = Number(localStorage.getItem('esaral_zoom'));
    if (Number.isFinite(saved) && saved >= MIN_ZOOM && saved <= MAX_ZOOM) {
      return saved;
    }
    return 100;
  });

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('esaral_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    localStorage.setItem('esaral_lang', language);
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    localStorage.setItem('esaral_zoom', String(zoom));
    document.documentElement.style.setProperty('--esaral-zoom', String(zoom / 100));
  }, [zoom]);

  useEffect(() => {
    localStorage.setItem('esaral_theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const zoomIn = () => setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP));
  const zoomOut = () => setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP));
  const resetZoom = () => setZoom(100);
  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const t = (key) => {
    const dict = translations[language] || translations.en;
    return dict[key] || translations.en[key] || key;
  };

  return (
    <AccessibilityContext.Provider
      value={{
        language,
        setLanguage,
        zoom,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
        zoomIn,
        zoomOut,
        resetZoom,
        theme,
        toggleTheme,
        t,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility must be used inside AccessibilityProvider');
  return ctx;
}
