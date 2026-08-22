import React from 'react';
import { ConnectionStatus, QuickPrompt } from '../types';
import { Mic, MicOff, Power, Flame, Youtube, Sparkles, HeartHandshake, Smile } from 'lucide-react';

interface ControlsProps {
  status: ConnectionStatus;
  isMuted: boolean;
  onToggleConnect: () => void;
  onToggleMute: () => void;
  onSendQuickPrompt: (promptText: string) => void;
  lastTranscription?: string;
}

const quickPrompts: QuickPrompt[] = [
  { id: 'witty', label: 'Witty Comeback', text: 'Tell me something witty and sassy about yourself!' },
  { id: 'youtube', label: 'Open YouTube', text: 'Can you open YouTube for me?' },
  { id: 'compliment', label: 'Flirt With Me', text: 'Give me a cute, flirty compliment!' },
  { id: 'reaction', label: 'Sassy Mood', text: 'Give me your best sassy reaction and show a reaction animation.' },
];

export const Controls: React.FC<ControlsProps> = ({
  status,
  isMuted,
  onToggleConnect,
  onToggleMute,
  onSendQuickPrompt,
  lastTranscription,
}) => {
  const isConnected = status === 'connected' || status === 'listening' || status === 'speaking' || status === 'thinking';

  return (
    <div className="w-full max-w-xl mx-auto px-4 pb-6 flex flex-col items-center space-y-4">
      {/* Live Audio Transcription Output Bar */}
      {lastTranscription && (
        <div className="w-full px-4 py-2.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs sm:text-sm text-pink-300/90 flex items-center space-x-2 shadow-lg backdrop-blur-md animate-fade-in">
          <Sparkles className="w-4 h-4 text-pink-400 shrink-0" />
          <p className="truncate italic">"{lastTranscription}"</p>
        </div>
      )}

      {/* Main Connection & Audio Toggle Bar */}
      <div className="flex items-center space-x-4 bg-slate-900/80 p-2 rounded-full border border-slate-800/80 backdrop-blur-xl shadow-2xl">
        {/* Mute Mic Button */}
        <button
          id="toggle-mute-btn"
          onClick={onToggleMute}
          disabled={!isConnected}
          className={`p-3.5 rounded-full transition cursor-pointer flex items-center justify-center ${
            !isConnected
              ? 'bg-slate-800/40 text-slate-600 cursor-not-allowed'
              : isMuted
              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white'
          }`}
          title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {/* Primary Power / Connect Button */}
        <button
          id="toggle-connect-btn"
          onClick={onToggleConnect}
          className={`px-6 py-3.5 rounded-full font-bold text-sm tracking-wide flex items-center space-x-2 transition shadow-lg cursor-pointer ${
            isConnected
              ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/40 border border-rose-400/30'
              : 'bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 hover:from-pink-400 hover:to-cyan-400 text-white shadow-pink-900/50'
          }`}
        >
          <Power className="w-4 h-4" />
          <span>{isConnected ? 'End Session' : 'Start Voice Chat'}</span>
        </button>
      </div>

      {/* Quick Voice Prompt Chips */}
      <div className="w-full flex items-center justify-center flex-wrap gap-2 pt-1">
        {quickPrompts.map((qp) => (
          <button
            key={qp.id}
            onClick={() => onSendQuickPrompt(qp.text)}
            className="px-3 py-1.5 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-pink-500/40 text-slate-300 hover:text-pink-300 text-xs font-medium transition backdrop-blur-md flex items-center space-x-1.5 cursor-pointer group"
          >
            {qp.id === 'witty' && <Flame className="w-3.5 h-3.5 text-orange-400 group-hover:scale-110 transition" />}
            {qp.id === 'youtube' && <Youtube className="w-3.5 h-3.5 text-red-500 group-hover:scale-110 transition" />}
            {qp.id === 'compliment' && <HeartHandshake className="w-3.5 h-3.5 text-pink-400 group-hover:scale-110 transition" />}
            {qp.id === 'reaction' && <Smile className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition" />}
            <span>{qp.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
