import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

export function ThemeToggle({ showLabel = true, className = '' }) {
  const { theme, isDark, toggleTheme } = useTheme();
  const nextLabel = isDark ? 'Light mode' : 'Dark mode';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextLabel.toLowerCase()}`}
      aria-pressed={!isDark}
      title={`Switch to ${nextLabel.toLowerCase()}`}
      data-theme-toggle={theme}
      className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 bg-[#151D32] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#20D9F2]/60 hover:text-white transition-all focus:outline-none focus:ring-2 focus:ring-[#20D9F2]/50 ${className}`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 text-amber-300 shrink-0" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-[#7548F5] shrink-0" />
      )}
      {showLabel && (
        <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
      )}
    </button>
  );
}
