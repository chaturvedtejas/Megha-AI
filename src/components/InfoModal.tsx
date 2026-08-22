import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Mic, Radio, Globe, ShieldCheck, Heart, X } from 'lucide-react';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-lg p-6 rounded-3xl bg-slate-900 border border-slate-800 text-slate-200 shadow-2xl relative overflow-hidden"
          >
            {/* Top Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Title */}
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 rounded-2xl bg-pink-500/10 border border-pink-500/30 text-pink-400">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-1.5">
                  Meet Megha AI <Heart className="w-4 h-4 text-pink-500 fill-pink-500" />
                </h3>
                <p className="text-xs text-pink-400 font-medium">
                  Real-time Voice-to-Voice AI Companion
                </p>
              </div>
            </div>

            {/* Features List */}
            <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed max-h-[60vh] overflow-y-auto pr-1">
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800">
                <h4 className="font-bold text-white flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wider text-pink-400">
                  <Mic className="w-4 h-4 text-pink-400" /> Gemini Live API (Audio-to-Audio)
                </h4>
                <p className="text-slate-400">
                  Powered by <code className="text-pink-300 font-mono">gemini-3.1-flash-live-preview</code>. Stream mic audio at PCM16 16kHz and listen to natural 24kHz audio output with ultra-low latency.
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800">
                <h4 className="font-bold text-white flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wider text-cyan-400">
                  <Sparkles className="w-4 h-4 text-cyan-400" /> Witty & Sassy Persona
                </h4>
                <p className="text-slate-400">
                  Megha has a confident, flirty, teasing girlfriend persona. Expect bold one-liners, playful sarcasm, and engaging conversation!
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800">
                <h4 className="font-bold text-white flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wider text-emerald-400">
                  <Globe className="w-4 h-4 text-emerald-400" /> Web Function Calling
                </h4>
                <p className="text-slate-400">
                  Ask Megha to open YouTube, Google, Spotify, Wikipedia, or any website! She will trigger browser tools instantly while keeping the conversation flowing.
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center space-x-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                <p className="text-xs text-slate-400">
                  <strong className="text-slate-200">Security & Privacy:</strong> All Gemini API credentials are securely managed server-side. Audio streams directly in real-time over encrypted WebSockets.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="mt-5 w-full py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 font-bold text-sm text-white shadow-lg hover:opacity-95 transition cursor-pointer"
            >
              Got it, let's talk! ✨
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
