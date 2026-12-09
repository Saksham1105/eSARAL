import { useEffect, useRef, useState } from 'react';
import { Globe, ZoomIn, ZoomOut, RotateCcw, Lightbulb, Sun, Moon, ChevronDown } from 'lucide-react';
import { SUPPORTED_LANGUAGES, useAccessibility } from '../context/AccessibilityContext.jsx';

export default function AccessibilityControls({ compact = false }) {
  const {
    language,
    setLanguage,
    zoom,
    minZoom,
    maxZoom,
    zoomIn,
    zoomOut,
    resetZoom,
    theme,
    toggleTheme,
    t,
  } = useAccessibility();

  const [langOpen, setLangOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  return (
    <div className={`flex items-center gap-1.5 ${compact ? 'flex-wrap justify-between pt-2' : 'flex-nowrap shrink-0'}`}>
      {/* Language Switcher Dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setLangOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-[#DFF6F7] transition hover:border-[#14B8A6]/60 hover:bg-white/15"
          aria-label="Select language"
          aria-expanded={langOpen}
        >
          <Globe className="h-3.5 w-3.5 text-[#14B8A6]" />
          <span>{currentLang.short}</span>
          <ChevronDown className="h-3 w-3 opacity-70" />
        </button>

        {langOpen && (
          <div className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-[#14B8A6]/30 bg-[#0B1F33] py-1 shadow-xl">
            {SUPPORTED_LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  setLanguage(item.code);
                  setLangOpen(false);
                }}
                className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition ${
                  language === item.code
                    ? 'bg-[#14B8A6]/20 font-semibold text-[#DFF6F7]'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {language === item.code && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#14B8A6]" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Zoom Controls (- | 100% | +) */}
      <div className="inline-flex items-center rounded-xl border border-white/15 bg-white/10 p-0.5 text-xs text-slate-200">
        <button
          type="button"
          onClick={zoomOut}
          disabled={zoom <= minZoom}
          title={t('zoomOut')}
          aria-label={t('zoomOut')}
          className="rounded-lg p-1.5 transition hover:bg-white/15 disabled:opacity-40"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={resetZoom}
          title={t('resetZoom')}
          aria-label={t('resetZoom')}
          className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-semibold text-[#DFF6F7] hover:text-white"
        >
          <span>{zoom}%</span>
          {zoom !== 100 && <RotateCcw className="h-2.5 w-2.5 opacity-80" />}
        </button>
        <button
          type="button"
          onClick={zoomIn}
          disabled={zoom >= maxZoom}
          title={t('zoomIn')}
          aria-label={t('zoomIn')}
          className="rounded-lg p-1.5 transition hover:bg-white/15 disabled:opacity-40"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Light / Dark Theme Bulb Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        title={t('toggleTheme')}
        aria-label={t('toggleTheme')}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
          theme === 'dark'
            ? 'border-[#14B8A6]/50 bg-[#14B8A6]/20 text-[#DFF6F7]'
            : 'border-white/15 bg-white/10 text-amber-200 hover:border-amber-300/50 hover:bg-white/15'
        }`}
      >
        <Lightbulb className={`h-3.5 w-3.5 ${theme === 'light' ? 'text-amber-300' : 'text-[#14B8A6]'}`} />
        {theme === 'light' ? (
          <Sun className="h-3 w-3 text-amber-200" />
        ) : (
          <Moon className="h-3 w-3 text-[#DFF6F7]" />
        )}
      </button>
    </div>
  );
}
