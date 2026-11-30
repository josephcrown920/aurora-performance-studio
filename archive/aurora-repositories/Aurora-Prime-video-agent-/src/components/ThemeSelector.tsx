import React from 'react';
import { Settings, CheckCircle2, MonitorSmartphone } from 'lucide-react';

export type AuroraTheme = 'glass' | 'cyber' | 'minimal' | 'editorial' | 'brutal';

interface ThemeSelectorProps {
  currentTheme: AuroraTheme;
  onThemeSelect: (theme: AuroraTheme) => void;
  isOpen: boolean;
  onClose: () => void;
}

const themeOptions = [
  {
    id: 'glass',
    name: 'Aurora Glassphere',
    desc: 'Deep space gradients with frosted glass layers. Cinematic & premium.',
    colors: ['#0a0914', '#3b82f6', '#a855f7'],
  },
  {
    id: 'cyber',
    name: 'Neon Cyberdeck',
    desc: 'High contrast dark mode, aggressive neon borders, monospaced tech grids.',
    colors: ['#080808', '#00f0ff', '#ff003c'],
  },
  {
    id: 'minimal',
    name: 'Swiss Minimalist',
    desc: 'Stark white space, high typographic hierarchy, pure greyscales.',
    colors: ['#fafafa', '#000000', '#4a4a4a'],
  },
  {
    id: 'editorial',
    name: 'Sepia Editorial',
    desc: 'Elegant serifs, soft warm cream tones, traditional publishing aesthetics.',
    colors: ['#f4f0e6', '#5c4033', '#8c2a1c'],
  },
  {
    id: 'brutal',
    name: 'Neo Brutalism',
    desc: 'Extreme contrasts, thick hard borders, aggressive colors, raw layout.',
    colors: ['#eeeeee', '#ff3366', '#4444ff'],
  }
];

export default function ThemeSelector({
  currentTheme,
  onThemeSelect,
  isOpen,
  onClose
}: ThemeSelectorProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-[var(--surface-color)] backdrop-blur-sm" 
        onClick={onClose} 
      />

      <div className="relative w-full max-w-3xl bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[85vh]">
        <div className="p-5 border-b border-[var(--border-color)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MonitorSmartphone className="w-5 h-5 text-[var(--primary-color)]" />
            <h2 className="text-lg font-display font-bold">Aurora Prime Skin Selection</h2>
          </div>
          <button 
            onClick={onClose}
            className="text-[var(--text-color)] opacity-60 hover:opacity-100 transition-opacity p-2 bg-[var(--surface-color)] rounded-lg font-mono text-xs cursor-pointer border border-[var(--border-color)]"
          >
            Close Panel
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {themeOptions.map((theme) => {
            const isActive = currentTheme === theme.id;
            return (
              <div 
                key={theme.id}
                onClick={() => onThemeSelect(theme.id as AuroraTheme)}
                className={`flex flex-col gap-3 p-4 rounded-xl cursor-pointer transition-all border ${
                  isActive 
                    ? 'border-[var(--primary-color)] ring-1 ring-[var(--accent-color)] shadow-lg bg-[var(--surface-color)] scale-[1.02]' 
                    : 'border-[var(--border-color)] bg-[var(--bg-color)] opacity-80 hover:opacity-100 hover:border-[var(--primary-color)]'
                }`}
              >
                <div className="flex items-start justify-between mb-1">
                  <div className="flex gap-1.5">
                    {theme.colors.map((color, idx) => (
                      <div 
                        key={idx} 
                        className="w-5 h-5 rounded-full border border-black/20" 
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  {isActive && (
                    <CheckCircle2 className="w-5 h-5 text-[var(--accent-color)]" />
                  )}
                </div>

                <div>
                  <h3 className="font-display font-bold text-base text-[var(--text-color)]">{theme.name}</h3>
                  <p className="text-xs mt-1.5 opacity-70 font-sans leading-relaxed">{theme.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-[var(--surface-color)] p-4 border-t border-[var(--border-color)] flex justify-between items-center text-xs opacity-70 font-mono">
          <p>Instantly hot-swapping global variables.</p>
          <p>Aurora System Engine</p>
        </div>
      </div>
    </div>
  );
}
