import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Mic, Globe, ShieldCheck, Heart, X, Radio } from 'lucide-react';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050816]/85 backdrop-blur-2xl">
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            className="w-full max-w-lg p-6 sm:p-7 rounded-3xl bg-[#050816]/95 border border-white/15 text-slate-200 shadow-[0_25px_60px_rgba(0,0,0,0.9)] relative overflow-hidden"
          >
            {/* Ambient Background Glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF4FD8]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#3DA9FC]/10 rounded-full blur-3xl pointer-events-none" />

            {/* Top Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer transition border border-white/5"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Title */}
            <div className="flex items-center space-x-3.5 mb-5">
              <div className="p-3 rounded-2xl bg-[#FF4FD8]/15 border border-[#FF4FD8]/30 text-[#FF4FD8] shadow-[0_0_15px_rgba(255,79,216,0.3)]">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-1.5 font-sans">
                  Megha AI Engine <Heart className="w-4 h-4 text-[#FF4FD8] fill-[#FF4FD8]" />
                </h3>
                <p className="text-xs text-[#FF4FD8] font-mono tracking-wide">
                  Futuristic Voice-First Live Companion
                </p>
              </div>
            </div>

            {/* Features List */}
            <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed max-h-[55vh] overflow-y-auto pr-1">
              <div className="p-3.5 rounded-2xl bg-[#0a0f2c]/80 border border-white/8">
                <h4 className="font-bold text-white flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wider text-[#FF4FD8] font-mono">
                  <Mic className="w-4 h-4 text-[#FF4FD8]" /> Gemini 3.1 Flash Live Audio
                </h4>
                <p className="text-slate-400 text-xs">
                  Native audio-to-audio bidirectional streaming at 16kHz PCM16 input and 24kHz audio output with real-time speech activity detection and instant voice interruption handling.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#0a0f2c]/80 border border-white/8">
                <h4 className="font-bold text-white flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wider text-[#3DA9FC] font-mono">
                  <Radio className="w-4 h-4 text-[#3DA9FC]" /> Liquid Wave Simulation
                </h4>
                <p className="text-slate-400 text-xs">
                  Smooth 60fps multi-layered liquid ribbon waves passing horizontally through Megha's central orb, dynamically reacting to mic frequencies and speech intensity with additive neon bloom.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#0a0f2c]/80 border border-white/8">
                <h4 className="font-bold text-white flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wider text-[#8A5CFF] font-mono">
                  <Globe className="w-4 h-4 text-[#8A5CFF]" /> Voice Function Calling
                </h4>
                <p className="text-slate-400 text-xs">
                  Ask Megha to open YouTube, Spotify, Google, GitHub, or Wikipedia. Tools execute automatically in real-time while voice conversation continues naturally.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#0a0f2c]/80 border border-white/8 flex items-center space-x-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                <p className="text-[11px] text-slate-400">
                  <strong className="text-slate-200">Security & Privacy:</strong> All API keys remain isolated server-side. Real-time audio streams over encrypted WebSockets.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="mt-5 w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FF4FD8] via-[#8A5CFF] to-[#3DA9FC] font-bold text-xs uppercase tracking-widest text-white shadow-[0_0_25px_rgba(255,79,216,0.5)] hover:opacity-95 transition cursor-pointer"
            >
              Start Conversation ✨
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
