import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ToolExecutionEvent } from '../types';
import { ExternalLink, CheckCircle2, Sparkles } from 'lucide-react';

interface ToolNotificationToastProps {
  events: ToolExecutionEvent[];
  onDismiss: (id: string) => void;
}

export const ToolNotificationToast: React.FC<ToolNotificationToastProps> = ({
  events,
  onDismiss,
}) => {
  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4 pointer-events-none flex flex-col space-y-2">
      <AnimatePresence>
        {events.map((evt) => (
          <motion.div
            key={evt.id}
            initial={{ y: -20, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className="pointer-events-auto w-full p-3.5 rounded-2xl bg-[#050816]/95 border border-[#FF4FD8]/40 text-slate-100 shadow-[0_15px_40px_rgba(0,0,0,0.8),0_0_20px_rgba(255,79,216,0.3)] backdrop-blur-2xl flex items-start space-x-3"
          >
            <div className="p-2 rounded-xl bg-[#FF4FD8]/15 border border-[#FF4FD8]/30 text-[#FF4FD8] shrink-0 mt-0.5">
              {evt.toolName === 'openWebsite' ? (
                <ExternalLink className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#FF4FD8] font-bold">
                  Voice HUD Action
                </span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="text-xs font-semibold text-slate-200 mt-0.5">{evt.message}</p>

              {evt.args.url && (
                <a
                  href={evt.args.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-[#3DA9FC] hover:underline flex items-center space-x-1 mt-1 truncate font-mono"
                >
                  <span>{evt.args.url}</span>
                  <ExternalLink className="w-3 h-3 inline" />
                </a>
              )}
            </div>

            <button
              onClick={() => onDismiss(evt.id)}
              className="text-slate-500 hover:text-white text-xs p-1 cursor-pointer transition"
            >
              ✕
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
