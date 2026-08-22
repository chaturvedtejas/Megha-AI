import React from 'react';
import { ConnectionStatus, ThemeColor } from '../types';
import { Sparkles, Palette, HelpCircle, Radio, Terminal } from 'lucide-react';

interface HeaderProps {
  status: ConnectionStatus;
  themeColor: ThemeColor;
  onThemeChange: (color: ThemeColor) => void;
  onOpenInfoModal: () => void;
  onOpenPythonModal: () => void;
}

const themeColors: { id: ThemeColor; name: string; bgClass: string }[] = [
  { id: 'neon-pink', name: 'Neon Pink', bgClass: 'bg-pink-500' },
  { id: 'cyan', name: 'Cyan', bgClass: 'bg-cyan-400' },
  { id: 'purple', name: 'Purple', bgClass: 'bg-purple-500' },
  { id: 'emerald', name: 'Emerald', bgClass: 'bg-emerald-400' },
  { id: 'amber', name: 'Amber', bgClass: 'bg-amber-400' },
  { id: 'rose', name: 'Rose', bgClass: 'bg-rose-500' },
];

export const Header: React.FC<HeaderProps> = ({
  status,
  themeColor,
  onThemeChange,
  onOpenInfoModal,
  onOpenPythonModal,
}) => {
  return (
    <header className="w-full px-4 sm:px-6 py-3.5 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/60 backdrop-blur-lg sticky top-0 z-30">
      {/* Brand Title */}
      <div className="flex items-center space-x-3">
        <div className="relative">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-pink-500 via-purple-600 to-cyan-400 flex items-center justify-center text-white font-black text-lg shadow-lg">
            M
          </div>
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-slate-950 ${
              status === 'speaking'
                ? 'bg-pink-500 animate-ping'
                : status === 'listening'
                ? 'bg-cyan-400 animate-pulse'
                : status === 'connected'
                ? 'bg-emerald-400'
                : status === 'connecting'
                ? 'bg-amber-400'
                : 'bg-slate-600'
            }`}
          />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="font-extrabold text-slate-100 text-base sm:text-lg tracking-tight flex items-center gap-1.5">
              Megha <Sparkles className="w-4 h-4 text-pink-400" />
            </h1>
            <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-pink-500/10 text-pink-400 border border-pink-500/20">
              Voice AI
            </span>
          </div>
          <p className="text-xs text-slate-400 hidden xs:block">
            Your sassy, confident AI companion
          </p>
        </div>
      </div>

      {/* Center Live Session Badge */}
      <div className="flex items-center space-x-2">
        <div
          className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center space-x-1.5 border backdrop-blur-md ${
            status === 'speaking' || status === 'listening' || status === 'connected'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : status === 'connecting'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              : 'bg-slate-800/80 border-slate-700 text-slate-400'
          }`}
        >
          <Radio
            className={`w-3.5 h-3.5 ${
              status === 'speaking' || status === 'listening' ? 'animate-pulse text-emerald-400' : ''
            }`}
          />
          <span className="capitalize text-[11px] font-mono tracking-wide">
            {status === 'disconnected' && 'Offline'}
            {status === 'connecting' && 'Connecting'}
            {status === 'connected' && 'Live Audio'}
            {status === 'listening' && 'Listening'}
            {status === 'speaking' && 'Megha Talking'}
            {status === 'thinking' && 'Processing'}
            {status === 'error' && 'Error'}
          </span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2">
        {/* Python Code Inspector Button */}
        <button
          id="python-code-btn"
          onClick={onOpenPythonModal}
          className="px-2.5 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 transition flex items-center space-x-1.5 cursor-pointer text-xs font-semibold"
          title="View Python Implementation (FastAPI & Standalone Client)"
        >
          <Terminal className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Python Code</span>
        </button>

        {/* Theme Color Picker Dropdown */}
        <div className="relative group">
          <button
            id="theme-selector-btn"
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition flex items-center justify-center cursor-pointer"
            title="Change Aura Color"
          >
            <Palette className="w-4 h-4 text-pink-400" />
          </button>

          <div className="absolute right-0 mt-2 w-36 py-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl opacity-0 group-hover:opacity-100 transition-all pointer-events-none group-hover:pointer-events-auto z-40">
            <div className="px-3 py-1 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
              Aura Color
            </div>
            {themeColors.map((tc) => (
              <button
                key={tc.id}
                onClick={() => onThemeChange(tc.id)}
                className={`w-full px-3 py-1.5 text-xs text-left flex items-center space-x-2 hover:bg-slate-800/80 cursor-pointer ${
                  themeColor === tc.id ? 'text-pink-400 font-semibold' : 'text-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${tc.bgClass}`} />
                <span>{tc.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Info Modal Trigger */}
        <button
          id="info-modal-btn"
          onClick={onOpenInfoModal}
          className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition flex items-center justify-center cursor-pointer"
          title="About Megha AI"
        >
          <HelpCircle className="w-4 h-4 text-cyan-400" />
        </button>
      </div>
    </header>
  );
};
