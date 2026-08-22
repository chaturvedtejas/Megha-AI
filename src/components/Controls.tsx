import React from 'react';
import { ConnectionStatus, QuickPrompt } from '../types';
import { Mic, MicOff, Power, Flame, Youtube, Sparkles, HeartHandshake, Smile, Radio } from 'lucide-react';
import { motion } from 'motion/react';

interface ControlsProps {
  status: ConnectionStatus;
  isMuted: boolean;
  onToggleConnect: () => void;
  onToggleMute: () => void;
  onSendQuickPrompt: (promptText: string) => void;
  lastTranscription?: string;
  inputVolume?: number;
}

const quickPrompts: QuickPrompt[] = [
  { id: 'witty', label: 'Sassy Comeback', text: 'Tell me something witty and sassy about yourself!' },
  { id: 'youtube', label: 'Open YouTube', text: 'Can you open YouTube for me?' },
  { id: 'compliment', label: 'Flirt With Me', text: 'Give me a cute, flirty compliment!' },
  { id: 'reaction', label: 'Show Attitude', text: 'Give me your best sassy reaction with an animation!' },
];

export const Controls: React.FC<ControlsProps> = ({
  status,
  isMuted,
  onToggleConnect,
  onToggleMute,
  onSendQuickPrompt,
  lastTranscription,
  inputVolume = 0,
}) => {
  const isConnected =
    status === 'connected' || status === 'listening' || status === 'speaking' || status === 'thinking';

  return (
    <div className="w-full max-w-xl mx-auto px-4 pb-6 flex flex-col items-center space-y-4 relative z-20">
      {/* Live Audio Transcription HUD Display */}
      {lastTranscription && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full px-4 py-2.5 rounded-2xl bg-[#050816]/90 border border-white/10 text-xs sm:text-sm text-cyan-200/95 flex items-center space-x-2.5 shadow-[0_0_25px_rgba(61,169,252,0.15)] backdrop-blur-xl"
        >
          <div className="p-1 rounded-md bg-cyan-500/20 text-cyan-400 shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <p className="truncate italic tracking-wide">"{lastTranscription}"</p>
        </motion.div>
      )}

      {/* Floating Futuristic Control Island */}
      <div className="flex items-center space-x-3 sm:space-x-4 bg-[#0a0f2c]/80 p-2 sm:p-2.5 rounded-full border border-white/12 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.15)]">
        {/* Mute Microphone Button */}
        <motion.button
          id="toggle-mute-btn"
          onClick={onToggleMute}
          disabled={!isConnected}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          className={`p-3.5 rounded-full transition cursor-pointer flex items-center justify-center relative ${
            !isConnected
              ? 'bg-slate-900/60 text-slate-600 border border-white/5 cursor-not-allowed'
              : isMuted
              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/50 shadow-[0_0_15px_rgba(244,63,94,0.4)]'
              : 'bg-slate-900/90 text-slate-200 border border-white/10 hover:text-white hover:border-cyan-400/40'
          }`}
          title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
        >
          {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          {!isMuted && isConnected && inputVolume > 0.05 && (
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          )}
        </motion.button>

        {/* Primary Power / Voice Session Trigger Button */}
        <motion.button
          id="toggle-connect-btn"
          onClick={onToggleConnect}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className={`px-6 sm:px-8 py-3.5 rounded-full font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center space-x-2.5 transition cursor-pointer relative overflow-hidden shadow-2xl ${
            isConnected
              ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white border border-rose-400/40 shadow-[0_0_25px_rgba(225,29,72,0.5)]'
              : 'bg-gradient-to-r from-[#FF4FD8] via-[#8A5CFF] to-[#3DA9FC] text-white border border-white/20 shadow-[0_0_30px_rgba(255,79,216,0.6)]'
          }`}
        >
          {/* Internal Shimmer Sweep */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full animate-[shimmer_2.5s_infinite]" />

          <Power className="w-4 h-4 shrink-0" />
          <span className="relative z-10">{isConnected ? 'Disconnect' : 'Start Voice Chat'}</span>
          <Radio className={`w-3.5 h-3.5 ${isConnected ? 'animate-pulse text-rose-200' : 'text-cyan-200'}`} />
        </motion.button>
      </div>

      {/* Floating Quick Action Voice Prompt Chips */}
      <div className="w-full flex items-center justify-center flex-wrap gap-2 pt-1">
        {quickPrompts.map((qp) => (
          <motion.button
            key={qp.id}
            onClick={() => onSendQuickPrompt(qp.text)}
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96 }}
            className="px-3.5 py-1.5 rounded-xl bg-[#050816]/75 border border-white/10 hover:border-[#FF4FD8]/60 text-slate-300 hover:text-white text-xs font-medium transition duration-200 backdrop-blur-xl flex items-center space-x-1.5 cursor-pointer group shadow-lg"
          >
            {qp.id === 'witty' && <Flame className="w-3.5 h-3.5 text-orange-400 group-hover:text-pink-400 transition" />}
            {qp.id === 'youtube' && <Youtube className="w-3.5 h-3.5 text-red-400 group-hover:scale-110 transition" />}
            {qp.id === 'compliment' && (
              <HeartHandshake className="w-3.5 h-3.5 text-pink-400 group-hover:text-rose-400 transition" />
            )}
            {qp.id === 'reaction' && <Smile className="w-3.5 h-3.5 text-cyan-400 group-hover:text-purple-400 transition" />}
            <span>{qp.label}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
};
