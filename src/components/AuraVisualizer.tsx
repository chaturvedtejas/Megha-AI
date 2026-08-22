import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ConnectionStatus, ThemeColor, VisualReactionMood } from '../types';
import { Sparkles, Heart, Flame, Zap, Smile, Volume2, Mic } from 'lucide-react';

interface AuraVisualizerProps {
  status: ConnectionStatus;
  inputVolume: number;
  outputVolume: number;
  themeColor: ThemeColor;
  reaction: VisualReactionMood;
  onMicClick: () => void;
}

const themeColorMap: Record<ThemeColor, { primary: string; glow: string; text: string; gradient: string }> = {
  'neon-pink': {
    primary: '#ec4899',
    glow: 'rgba(236, 72, 153, 0.6)',
    text: 'text-pink-400',
    gradient: 'from-pink-500 to-rose-600',
  },
  cyan: {
    primary: '#06b6d4',
    glow: 'rgba(6, 182, 212, 0.6)',
    text: 'text-cyan-400',
    gradient: 'from-cyan-400 to-blue-600',
  },
  purple: {
    primary: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.6)',
    text: 'text-purple-400',
    gradient: 'from-purple-500 to-indigo-600',
  },
  emerald: {
    primary: '#10b981',
    glow: 'rgba(16, 185, 129, 0.6)',
    text: 'text-emerald-400',
    gradient: 'from-emerald-400 to-teal-600',
  },
  amber: {
    primary: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.6)',
    text: 'text-amber-400',
    gradient: 'from-amber-400 to-orange-600',
  },
  rose: {
    primary: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.6)',
    text: 'text-rose-400',
    gradient: 'from-rose-500 to-pink-600',
  },
};

export const AuraVisualizer: React.FC<AuraVisualizerProps> = ({
  status,
  inputVolume,
  outputVolume,
  themeColor,
  reaction,
  onMicClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const theme = themeColorMap[themeColor] || themeColorMap['neon-pink'];

  // Calculate dynamic scale & volume response
  const activeVolume = status === 'speaking' ? outputVolume : inputVolume;
  const targetScale = 1 + activeVolume * 0.8;

  // Render reactive canvas particles & wave frequency ring
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrameId: number;
    let angle = 0;

    const resize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 320;
      canvas.height = canvas.parentElement?.clientHeight || 320;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: { x: number; y: number; r: number; speed: number; angle: number; color: string }[] = [];
    const particleCount = 28;

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 2 + 1,
        speed: Math.random() * 0.8 + 0.2,
        angle: Math.random() * Math.PI * 2,
        color: theme.primary,
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const baseRadius = Math.min(centerX, centerY) * 0.45;

      angle += 0.02 + activeVolume * 0.05;

      // Draw Orbit Wave Ring
      ctx.beginPath();
      const numPoints = 60;
      for (let i = 0; i <= numPoints; i++) {
        const theta = (i / numPoints) * Math.PI * 2;
        const wave = Math.sin(theta * 6 + angle) * (8 + activeVolume * 35);
        const r = baseRadius * targetScale + wave;
        const x = centerX + Math.cos(theta) * r;
        const y = centerY + Math.sin(theta) * r;

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = status === 'speaking' ? 3 : 1.5;
      ctx.shadowColor = theme.primary;
      ctx.shadowBlur = 15 + activeVolume * 25;
      ctx.stroke();

      // Draw Outer Secondary Wave
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const theta = (i / numPoints) * Math.PI * 2;
        const wave = Math.cos(theta * 4 - angle * 1.5) * (5 + activeVolume * 20);
        const r = baseRadius * 1.25 * targetScale + wave;
        const x = centerX + Math.cos(theta) * r;
        const y = centerY + Math.sin(theta) * r;

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = `${theme.primary}55`;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Render Floating Neon Particles
      particles.forEach((p) => {
        p.angle += 0.01 * p.speed;
        const dist = baseRadius * 1.1 + Math.sin(p.angle) * 30;
        const px = centerX + Math.cos(p.angle) * dist;
        const py = centerY + Math.sin(p.angle) * dist;

        ctx.beginPath();
        ctx.arc(px, py, p.r * (1 + activeVolume), 0, Math.PI * 2);
        ctx.fillStyle = theme.primary;
        ctx.shadowColor = theme.primary;
        ctx.shadowBlur = 8;
        ctx.fill();
      });

      animFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [theme, activeVolume, targetScale, status]);

  return (
    <div className="relative w-full max-w-sm aspect-square mx-auto flex items-center justify-center select-none">
      {/* Background Radial Glow */}
      <motion.div
        animate={{
          scale: [1, 1.1, 1],
          opacity: status === 'speaking' ? [0.6, 0.9, 0.6] : [0.3, 0.5, 0.3],
        }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-0 rounded-full blur-3xl pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${theme.glow} 0%, transparent 70%)`,
        }}
      />

      {/* Canvas Layer for Soundwave Orbit */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-0" />

      {/* Center Interactive Orb Button */}
      <motion.button
        id="megha-orb-button"
        onClick={onMicClick}
        animate={{
          scale: targetScale,
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="relative z-10 w-48 h-48 sm:w-56 sm:h-56 rounded-full p-1 cursor-pointer outline-none focus:outline-none group"
      >
        {/* Animated Outer Ring */}
        <div
          className="absolute -inset-2 rounded-full blur-md opacity-75 group-hover:opacity-100 transition duration-300"
          style={{ background: `linear-gradient(135deg, ${theme.primary}, #3b82f6)` }}
        />

        {/* Inner Glowing Core */}
        <div className="relative w-full h-full rounded-full bg-slate-950/90 border border-slate-800 backdrop-blur-xl flex flex-col items-center justify-center overflow-hidden shadow-2xl">
          {/* Internal Swirling Gradient */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
            className="absolute -inset-10 opacity-30 rounded-full blur-xl"
            style={{
              background: `conic-gradient(from 0deg, ${theme.primary}, #3b82f6, #ec4899, ${theme.primary})`,
            }}
          />

          {/* Status Icon & Avatar Core */}
          <div className="relative z-10 flex flex-col items-center justify-center space-y-2 text-white">
            <AnimatePresence mode="wait">
              {status === 'connecting' && (
                <motion.div
                  key="connecting"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, rotate: 360 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ rotate: { duration: 2, repeat: Infinity, ease: 'linear' } }}
                  className="p-3 rounded-full bg-slate-900/80 border border-cyan-500/30"
                >
                  <Zap className="w-8 h-8 text-cyan-400" />
                </motion.div>
              )}

              {status === 'speaking' && (
                <motion.div
                  key="speaking"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: [1, 1.2, 1], opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                  className="p-3 rounded-full bg-pink-500/20 border border-pink-500/40"
                >
                  <Volume2 className={`w-10 h-10 ${theme.text}`} />
                </motion.div>
              )}

              {status === 'listening' && (
                <motion.div
                  key="listening"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: [1, 1.15, 1], opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.6, repeat: Infinity }}
                  className="p-3 rounded-full bg-cyan-500/20 border border-cyan-500/40"
                >
                  <Mic className="w-10 h-10 text-cyan-400" />
                </motion.div>
              )}

              {status === 'thinking' && (
                <motion.div
                  key="thinking"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, rotate: [0, 180, 360] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="p-3 rounded-full bg-purple-500/20 border border-purple-500/40"
                >
                  <Sparkles className="w-9 h-9 text-purple-400" />
                </motion.div>
              )}

              {(status === 'connected' || status === 'disconnected' || status === 'error') && (
                <motion.div
                  key="idle"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-2xl tracking-tight shadow-inner"
                    style={{ background: `linear-gradient(135deg, ${theme.primary}, #1e1b4b)` }}
                  >
                    M
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Persona Title / Status Text */}
            <div className="text-center mt-1">
              <span className="block font-bold text-lg tracking-wider text-slate-100 drop-shadow-md">
                MEGHA
              </span>
              <span className="text-[11px] font-medium tracking-widest uppercase text-slate-400 block">
                {status === 'disconnected' && 'Tap to Start'}
                {status === 'connecting' && 'Connecting...'}
                {status === 'connected' && 'Ready • Talk now'}
                {status === 'listening' && 'Listening...'}
                {status === 'speaking' && 'Speaking...'}
                {status === 'thinking' && 'Thinking...'}
                {status === 'error' && 'Tap to Retry'}
              </span>
            </div>
          </div>
        </div>
      </motion.button>

      {/* Visual Reaction Overlay Badge */}
      <AnimatePresence>
        {reaction !== 'idle' && (
          <motion.div
            initial={{ scale: 0, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0, y: -20, opacity: 0 }}
            className="absolute -top-4 z-20 px-4 py-1.5 rounded-full bg-slate-900/90 border border-pink-500/50 text-pink-300 font-semibold text-xs flex items-center space-x-1.5 shadow-lg backdrop-blur-md"
          >
            {reaction === 'wink' && <span>😉 Winking at you!</span>}
            {reaction === 'sass' && <span>💅 Pure Sassy energy!</span>}
            {reaction === 'blush' && <span className="flex items-center space-x-1"><Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" /> <span>Blushing cutely</span></span>}
            {reaction === 'laugh' && <span className="flex items-center space-x-1"><Smile className="w-3.5 h-3.5 text-amber-400" /> <span>Giggling warmly</span></span>}
            {reaction === 'fire' && <span className="flex items-center space-x-1"><Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" /> <span>Too spicy!</span></span>}
            {reaction === 'heart' && <span className="flex items-center space-x-1"><Heart className="w-3.5 h-3.5 text-pink-500 fill-pink-500" /> <span>Sending love</span></span>}
            {reaction === 'shock' && <span>😲 Oh snapshot!</span>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
