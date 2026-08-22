import React from 'react';
import { ConnectionStatus, ThemeColor } from '../types';
import { Sparkles, Palette, HelpCircle, Radio, Terminal, Cpu } from 'lucide-react';
import { motion } from 'motion/react';

interface HeaderProps {
  status: ConnectionStatus;
  themeColor: ThemeColor;
  onThemeChange: (color: ThemeColor) => void;
  onOpenInfoModal: () => void;
  onOpenPythonModal: () => void;
}

const themeColors: { id: ThemeColor; name: string; bgClass: string; hex: string }[] = [
  { id: 'neon-pink', name: 'Neon Pink', bgClass: 'bg-[#FF4FD8]', hex: '#FF4FD8' },
  { id: 'cyan', name: 'Electric Cyan', bgClass: 'bg-[#3DA9FC]', hex: '#3DA9FC' },
  { id: 'purple', name: 'Cyber Purple', bgClass: 'bg-[#8A5CFF]', hex: '#8A5CFF' },
  { id: 'emerald', name: 'Emerald Wave', bgClass: 'bg-[#10b981]', hex: '#10b981' },
  { id: 'amber', name: 'Solar Amber', bgClass: 'bg-[#f59e0b]', hex: '#f59e0b' },
  { id: 'rose', name: 'Crimson Rose', bgClass: 'bg-[#f43f5e]', hex: '#f43f5e' },
];

export const Header: React.FC<HeaderProps> = ({
  status,
  themeColor,
  onThemeChange,
  onOpenInfoModal,
  onOpenPythonModal,
}) => {
  return (
    <header className="w-full px-4 sm:px-8 py-3 flex items-center justify-between border-b border-white/8 bg-[#050816]/75 backdrop-blur-2xl sticky top-0 z-40 shadow-2xl">
      {/* Brand & AI Title */}
      <div className="flex items-center space-x-3.5">
        <div className="relative">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-[#FF4FD8] via-[#8A5CFF] to-[#3DA9FC] p-[1px] shadow-[0_0_20px_rgba(255,79,216,0.5)]">
            <div className="w-full h-full rounded-2xl bg-[#050816] flex items-center justify-center text-white font-black text-lg">
              M
            </div>
          </div>
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#050816] ${
              status === 'speaking'
                ? 'bg-[#FF4FD8] animate-ping'
                : status === 'listening'
                ? 'bg-[#3DA9FC] animate-pulse'
                : status === 'connected'
                ? 'bg-emerald-400'
                : status === 'connecting'
                ? 'bg-amber-400 animate-pulse'
                : 'bg-slate-600'
            }`}
          />
        </div>

        <div>
          <div className="flex items-center space-x-2">
            <h1 className="font-extrabold text-white text-base sm:text-lg tracking-tight flex items-center gap-1.5 font-sans">
              Megha AI
              <Sparkles className="w-4 h-4 text-[#FF4FD8]" />
            </h1>
            <span className="hidden sm:inline-flex items-center space-x-1 px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-widest rounded-full bg-[#FF4FD8]/15 text-[#FF4FD8] border border-[#FF4FD8]/30">
              <Cpu className="w-2.5 h-2.5" />
              <span>LIVE V2</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-400 hidden xs:block font-mono">
            Sassy • Witty • Voice-Native Companion
          </p>
        </div>
      </div>

      {/* Center Live Session HUD Badge */}
      <div className="flex items-center space-x-2">
        <div
          className={`px-3 py-1 rounded-full text-xs font-mono font-semibold flex items-center space-x-2 border backdrop-blur-md ${
            status === 'speaking'
              ? 'bg-[#FF4FD8]/15 border-[#FF4FD8]/40 text-[#FF4FD8] shadow-[0_0_15px_rgba(255,79,216,0.3)]'
              : status === 'listening'
              ? 'bg-[#3DA9FC]/15 border-[#3DA9FC]/40 text-[#3DA9FC] shadow-[0_0_15px_rgba(61,169,252,0.3)]'
              : status === 'connected'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
              : status === 'connecting'
              ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
              : 'bg-slate-900/80 border-white/10 text-slate-400'
          }`}
        >
          <Radio
            className={`w-3 h-3 ${
              status === 'speaking' || status === 'listening' ? 'animate-pulse' : ''
            }`}
          />
          <span className="capitalize text-[11px] tracking-wider">
            {status === 'disconnected' && 'Idle / Standby'}
            {status === 'connecting' && 'Connecting...'}
            {status === 'connected' && 'Live Audio Ready'}
            {status === 'listening' && 'Listening...'}
            {status === 'speaking' && 'Speaking...'}
            {status === 'thinking' && 'Thinking...'}
            {status === 'error' && 'Error'}
          </span>
        </div>
      </div>

      {/* Right Controls Island */}
      <div className="flex items-center space-x-2">
        {/* Python Architecture Code Modal Trigger */}
        <motion.button
          id="python-code-btn"
          onClick={onOpenPythonModal}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 transition flex items-center space-x-1.5 cursor-pointer text-xs font-semibold shadow-[0_0_15px_rgba(245,158,11,0.2)]"
          title="Inspect Modular Python Code (FastAPI, WebSockets, google-genai Live SDK)"
        >
          <Terminal className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline font-mono">Python Code</span>
        </motion.button>

        {/* Aura / Theme Color Dropdown */}
        <div className="relative group">
          <button
            id="theme-selector-btn"
            className="p-2 rounded-xl bg-slate-900/80 border border-white/10 text-slate-300 hover:text-white hover:border-pink-500/50 transition flex items-center justify-center cursor-pointer shadow-lg"
            title="Aura Mood Theme"
          >
            <Palette className="w-4 h-4 text-[#FF4FD8]" />
          </button>

          <div className="absolute right-0 mt-2 w-40 p-2 bg-[#050816] border border-white/15 rounded-2xl shadow-2xl opacity-0 group-hover:opacity-100 transition-all pointer-events-none group-hover:pointer-events-auto z-50 backdrop-blur-3xl">
            <div className="px-2 py-1 text-[9px] font-mono font-bold uppercase text-slate-400 tracking-wider">
              Aura Color
            </div>
            {themeColors.map((tc) => (
              <button
                key={tc.id}
                onClick={() => onThemeChange(tc.id)}
                className={`w-full px-2.5 py-1.5 text-xs text-left flex items-center space-x-2 rounded-lg hover:bg-white/10 cursor-pointer transition ${
                  themeColor === tc.id ? 'text-[#FF4FD8] font-bold bg-white/5' : 'text-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${tc.bgClass} shadow-[0_0_8px_${tc.hex}]`} />
                <span className="truncate">{tc.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Info Modal Button */}
        <button
          id="info-modal-btn"
          onClick={onOpenInfoModal}
          className="p-2 rounded-xl bg-slate-900/80 border border-white/10 text-slate-300 hover:text-white hover:border-cyan-400/50 transition flex items-center justify-center cursor-pointer shadow-lg"
          title="About Megha AI Voice Engine"
        >
          <HelpCircle className="w-4 h-4 text-[#3DA9FC]" />
        </button>
      </div>
    </header>
  );
};
