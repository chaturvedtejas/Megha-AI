import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ConnectionStatus, ThemeColor, VisualReactionMood } from '../types';
import { Sparkles, Heart, Flame, Smile, Mic, Volume2, Zap } from 'lucide-react';

interface AuraVisualizerProps {
  status: ConnectionStatus;
  inputVolume: number;
  outputVolume: number;
  themeColor: ThemeColor;
  reaction: VisualReactionMood;
  onMicClick: () => void;
  sessionDuration: number; // in seconds
}

export const AuraVisualizer: React.FC<AuraVisualizerProps> = ({
  status,
  inputVolume,
  outputVolume,
  themeColor,
  reaction,
  onMicClick,
  sessionDuration,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [interruptionTrigger, setInterruptionTrigger] = useState<number>(0);
  const lastInputVolRef = useRef<number>(0);

  // Detect voice interruption surge (user suddenly speaks while Megha was speaking)
  useEffect(() => {
    if (status === 'speaking' && inputVolume > 0.15 && lastInputVolRef.current <= 0.1) {
      setInterruptionTrigger((prev) => prev + 1);
    }
    lastInputVolRef.current = inputVolume;
  }, [inputVolume, status]);

  // Dynamic volume & intensity
  const activeVolume = status === 'speaking' ? outputVolume : inputVolume;
  const isConnected =
    status === 'connected' || status === 'listening' || status === 'speaking' || status === 'thinking';

  // Format session timer (mm:ss)
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // High-performance Liquid Wave & Orbital Equalizer Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let time = 0;
    let shockwaveRadius = 0;
    let shockwaveAlpha = 0;

    const resize = () => {
      if (!canvas.parentElement) return;
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Orbiting particle quantum cloud for Thinking / Idle states
    const orbitParticles: {
      angle: number;
      speed: number;
      distance: number;
      radius: number;
      color: string;
      alpha: number;
    }[] = [];

    const particleColors = ['#FF4FD8', '#8A5CFF', '#3DA9FC', '#FFFFFF'];
    for (let i = 0; i < 36; i++) {
      orbitParticles.push({
        angle: (i / 36) * Math.PI * 2,
        speed: (Math.random() * 0.02 + 0.01) * (Math.random() > 0.5 ? 1 : -1),
        distance: Math.random() * 35 + 110,
        radius: Math.random() * 2 + 1,
        color: particleColors[Math.floor(Math.random() * particleColors.length)],
        alpha: Math.random() * 0.7 + 0.3,
      });
    }

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      // Speed & Amplitude modulation based on State & Voice Volume
      let speedMult = 1.0;
      let ampMult = 1.0;
      let waveDirection = 1; // 1 = Left to Right, -1 = Inward/Right to Left

      if (status === 'listening') {
        speedMult = 1.4 + activeVolume * 2.5;
        ampMult = 1.2 + activeVolume * 3.5;
        waveDirection = -1; // flows toward Megha
      } else if (status === 'speaking') {
        speedMult = 2.0 + activeVolume * 4.0;
        ampMult = 2.2 + activeVolume * 5.0;
        waveDirection = 1;
      } else if (status === 'thinking') {
        speedMult = 1.8;
        ampMult = 0.8;
        waveDirection = 1;
      } else {
        // Idle
        speedMult = 0.7;
        ampMult = 0.5;
        waveDirection = 1;
      }

      time += 0.02 * speedMult;

      // Draw Multi-Layered Liquid Waves (passing horizontally through the orb)
      ctx.save();
      ctx.globalCompositeOperation = 'screen'; // Additive bloom glow blending

      const waveConfigs = [
        {
          colorStart: 'rgba(255, 79, 216, 0.45)', // Neon Pink
          colorEnd: 'rgba(138, 92, 255, 0.1)',
          strokeColor: '#FF4FD8',
          freq: 0.008,
          phaseOffset: 0,
          yOffset: 0,
          ampBase: 24,
          lineWidth: status === 'speaking' ? 3.5 : 2,
        },
        {
          colorStart: 'rgba(61, 169, 252, 0.40)', // Electric Blue/Cyan
          colorEnd: 'rgba(138, 92, 255, 0.08)',
          strokeColor: '#3DA9FC',
          freq: 0.012,
          phaseOffset: 2.1,
          yOffset: 12,
          ampBase: 28,
          lineWidth: status === 'listening' ? 3.5 : 2,
        },
        {
          colorStart: 'rgba(138, 92, 255, 0.42)', // Purple
          colorEnd: 'rgba(255, 79, 216, 0.05)',
          strokeColor: '#8A5CFF',
          freq: 0.006,
          phaseOffset: 4.2,
          yOffset: -10,
          ampBase: 20,
          lineWidth: 2,
        },
        {
          colorStart: 'rgba(255, 255, 255, 0.35)', // Luminous Silk Ribbon
          colorEnd: 'rgba(61, 169, 252, 0.05)',
          strokeColor: '#FFFFFF',
          freq: 0.015,
          phaseOffset: 1.2,
          yOffset: -4,
          ampBase: 16,
          lineWidth: 1.5,
        },
      ];

      waveConfigs.forEach((wave) => {
        ctx.beginPath();
        const yBase = centerY + wave.yOffset;
        const amplitude = wave.ampBase * ampMult;

        // Smooth wave path across width
        for (let x = 0; x <= width; x += 4) {
          // Calculate fluid organic deformation
          const distFromCenter = Math.abs(x - centerX);
          const centerAttenuation = Math.max(0.3, 1 - (distFromCenter / (width * 0.7)) ** 2);

          const harmonic1 = Math.sin(x * wave.freq + time * waveDirection + wave.phaseOffset);
          const harmonic2 = Math.cos(x * wave.freq * 1.6 - time * 0.8 * waveDirection);
          const harmonic3 = Math.sin((x + centerY) * 0.004 + time * 1.5);

          const waveY =
            yBase +
            (harmonic1 * 0.65 + harmonic2 * 0.25 + harmonic3 * 0.1) * amplitude * centerAttenuation;

          if (x === 0) {
            ctx.moveTo(x, waveY);
          } else {
            ctx.lineTo(x, waveY);
          }
        }

        // Stroke luminous neon wave contour
        ctx.strokeStyle = wave.strokeColor;
        ctx.lineWidth = wave.lineWidth;
        ctx.shadowColor = wave.strokeColor;
        ctx.shadowBlur = 16 + activeVolume * 24;
        ctx.stroke();

        // Fill subtle gradient ribbon beneath
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, yBase - amplitude, 0, height);
        grad.addColorStop(0, wave.colorStart);
        grad.addColorStop(1, wave.colorEnd);
        ctx.fillStyle = grad;
        ctx.fill();
      });

      ctx.restore();

      // Draw Tiny Radial Equalizer Indicators & Orbiting Frequency Ticks around Orb
      const orbRadius = Math.min(centerX, centerY) * 0.52;
      const numEqualizerTicks = 48;

      ctx.save();
      for (let i = 0; i < numEqualizerTicks; i++) {
        const theta = (i / numEqualizerTicks) * Math.PI * 2;
        // Dynamic tick length based on angle frequency harmonic and audio volume
        const freqWave =
          Math.sin(theta * 8 + time * 2) * 0.4 +
          Math.cos(theta * 4 - time * 3) * 0.3 +
          Math.sin(theta * 12 + time * 4) * 0.3;

        const baseTickLength = isConnected ? 6 : 3;
        const reactiveTickLength = baseTickLength + Math.max(0, freqWave + 0.5) * (18 * activeVolume + 6);

        const innerR = orbRadius + 14;
        const outerR = innerR + reactiveTickLength;

        const x1 = centerX + Math.cos(theta) * innerR;
        const y1 = centerY + Math.sin(theta) * innerR;
        const x2 = centerX + Math.cos(theta) * outerR;
        const y2 = centerY + Math.sin(theta) * outerR;

        // Gradient color along circle
        const tickColor =
          i % 3 === 0
            ? '#FF4FD8'
            : i % 3 === 1
            ? '#3DA9FC'
            : '#8A5CFF';

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = tickColor;
        ctx.globalAlpha = 0.5 + activeVolume * 0.5;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();

      // Render Orbiting Particle Ring (Thinking / Speaking energetic aura)
      if (status === 'thinking' || status === 'speaking' || isConnected) {
        ctx.save();
        orbitParticles.forEach((p) => {
          p.angle += p.speed * (status === 'thinking' ? 2.5 : 1 + activeVolume * 2);
          const dist = orbRadius + 22 + Math.sin(p.angle * 3 + time) * 12;
          const px = centerX + Math.cos(p.angle) * dist;
          const py = centerY + Math.sin(p.angle) * dist;

          ctx.beginPath();
          ctx.arc(px, py, p.radius * (1 + activeVolume * 0.8), 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha * (0.6 + activeVolume * 0.4);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.fill();
        });
        ctx.restore();
      }

      // Handle Interruption Shockwave Ripple Animation
      if (shockwaveAlpha > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, shockwaveRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(61, 169, 252, ${shockwaveAlpha})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = '#3DA9FC';
        ctx.shadowBlur = 20;
        ctx.stroke();
        ctx.restore();

        shockwaveRadius += 6;
        shockwaveAlpha -= 0.03;
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [status, activeVolume, isConnected]);

  return (
    <div className="relative w-full max-w-2xl h-[420px] sm:h-[460px] mx-auto flex flex-col items-center justify-center select-none overflow-visible">
      {/* Liquid Wave & Additive Bloom Canvas (Passes horizontally through orb) */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-0"
      />

      {/* Volumetric Neon Ambient Glow Halo */}
      <motion.div
        animate={{
          scale: status === 'speaking' ? [1, 1.25, 1] : [1, 1.08, 1],
          opacity: status === 'speaking' ? [0.65, 0.95, 0.65] : [0.35, 0.55, 0.35],
        }}
        transition={{ duration: status === 'speaking' ? 1.5 : 3.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute w-72 h-72 sm:w-80 sm:h-80 rounded-full blur-3xl pointer-events-none z-0"
        style={{
          background:
            status === 'speaking'
              ? 'radial-gradient(circle, rgba(255,79,216,0.65) 0%, rgba(138,92,255,0.45) 45%, transparent 75%)'
              : status === 'listening'
              ? 'radial-gradient(circle, rgba(61,169,252,0.65) 0%, rgba(138,92,255,0.45) 50%, transparent 75%)'
              : 'radial-gradient(circle, rgba(138,92,255,0.45) 0%, rgba(255,79,216,0.25) 50%, transparent 75%)',
        }}
      />

      {/* Main Central Orb Hero */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        <motion.button
          id="megha-orb-button"
          onClick={onMicClick}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          animate={{
            scale: 1 + activeVolume * 0.35,
          }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
          className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-full cursor-pointer outline-none focus:outline-none group p-1.5 flex items-center justify-center"
          title="Tap to speak with Megha AI"
        >
          {/* Outer Glassmorphism Bezel with Multi-Chromatic Neon Rim */}
          <div className="absolute -inset-1 rounded-full p-[2px] bg-gradient-to-tr from-pink-500 via-purple-600 to-cyan-400 opacity-80 group-hover:opacity-100 blur-sm transition duration-500" />
          <div className="absolute -inset-0.5 rounded-full p-[1.5px] bg-gradient-to-r from-[#FF4FD8] via-[#8A5CFF] to-[#3DA9FC] opacity-90 transition duration-300" />

          {/* Inner Deep Black Glass Chamber */}
          <div className="relative w-full h-full rounded-full bg-[#050816]/90 border border-white/15 backdrop-blur-2xl flex flex-col items-center justify-center overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.9),inset_0_0_30px_rgba(255,79,216,0.18)]">
            {/* Spinning Holographic Prism Gradients */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
              className="absolute -inset-12 opacity-35 rounded-full blur-xl pointer-events-none"
              style={{
                background:
                  'conic-gradient(from 0deg, #FF4FD8, #8A5CFF, #3DA9FC, #FF4FD8)',
              }}
            />

            {/* Subtle Horizon Scan Line */}
            <div className="absolute inset-x-0 top-1/2 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent pointer-events-none" />

            {/* Stylized Avatar & Breathing Female Silhouette */}
            <div className="relative z-10 flex flex-col items-center justify-center text-center">
              {/* Organic Breathing Silhouette Container */}
              <motion.div
                animate={{
                  y: [0, -3, 0],
                  scale: [1, 1.03, 1],
                  opacity: [0.88, 1, 0.88],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="relative mb-1 flex items-center justify-center"
              >
                {/* Silhouette Glow Backdrop */}
                <div className="absolute w-20 h-20 rounded-full bg-gradient-to-b from-pink-500/30 to-purple-600/30 blur-md pointer-events-none" />

                {/* Soft Futuristic Female Avatar Icon / Hologram */}
                <svg
                  viewBox="0 0 100 100"
                  className="w-16 h-16 sm:w-18 sm:h-18 drop-shadow-[0_0_12px_rgba(255,79,216,0.8)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="avatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="40%" stopColor="#FF4FD8" />
                      <stop offset="100%" stopColor="#3DA9FC" />
                    </linearGradient>
                    <radialGradient id="headGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#FF4FD8" stopOpacity="0.8" />
                      <stop offset="100%" stopColor="#8A5CFF" stopOpacity="0.2" />
                    </radialGradient>
                  </defs>

                  {/* Halo Ring */}
                  <circle
                    cx="50"
                    cy="32"
                    r="22"
                    stroke="url(#avatarGrad)"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    className="opacity-70 animate-spin"
                    style={{ transformOrigin: '50px 32px', animationDuration: '18s' }}
                  />

                  {/* Female Head & Silhouette */}
                  <path
                    d="M50 18 C41 18 35 24 35 34 C35 43 41 49 50 49 C59 49 65 43 65 34 C65 24 59 18 50 18 Z"
                    fill="url(#headGlow)"
                    stroke="url(#avatarGrad)"
                    strokeWidth="1.8"
                  />
                  {/* Subtle hair sweep contour */}
                  <path
                    d="M37 28 C42 20 58 20 63 28 C64 34 60 40 50 43"
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    className="opacity-80"
                  />

                  {/* Elegant Neck & Shoulders */}
                  <path
                    d="M45 49 L45 56 C34 58 24 67 22 79 C28 81 72 81 78 79 C76 67 66 58 55 56 L55 49"
                    stroke="url(#avatarGrad)"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="rgba(138, 92, 255, 0.15)"
                  />

                  {/* Core Neural Spark */}
                  <circle cx="50" cy="34" r="2.5" fill="#FFFFFF" className="animate-ping" style={{ animationDuration: '3s' }} />
                  <circle cx="50" cy="34" r="2" fill="#3DA9FC" />
                </svg>
              </motion.div>

              {/* Bold Futuristic "MEGHA" Typography */}
              <div className="relative">
                <span className="block font-black text-xl sm:text-2xl tracking-[0.25em] text-white drop-shadow-[0_0_15px_rgba(255,79,216,0.7)] font-sans">
                  MEGHA
                </span>
                <div className="flex items-center justify-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  <span className="text-[10px] tracking-[0.3em] uppercase text-cyan-300 font-semibold font-mono">
                    VOICE AI
                  </span>
                </div>
              </div>
            </div>

            {/* Active Voice State Overlays */}
            <div className="absolute bottom-2.5 z-20 flex items-center justify-center">
              {status === 'speaking' && (
                <div className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-pink-500/20 border border-pink-500/40 text-pink-300 text-[10px] font-mono animate-pulse">
                  <Volume2 className="w-3 h-3 text-pink-400" />
                  <span>Speaking</span>
                </div>
              )}
              {status === 'listening' && (
                <div className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[10px] font-mono animate-pulse">
                  <Mic className="w-3 h-3 text-cyan-400" />
                  <span>Listening</span>
                </div>
              )}
              {status === 'thinking' && (
                <div className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-[10px] font-mono animate-pulse">
                  <Zap className="w-3 h-3 text-purple-400" />
                  <span>Thinking</span>
                </div>
              )}
            </div>
          </div>
        </motion.button>

        {/* Emotion / Mood Reaction Badge (Floating Above Orb) */}
        <AnimatePresence>
          {reaction !== 'idle' && (
            <motion.div
              initial={{ scale: 0, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0, y: -15, opacity: 0 }}
              className="absolute -top-6 z-30 px-4 py-1.5 rounded-full bg-[#050816]/95 border border-pink-500/60 text-pink-200 font-semibold text-xs flex items-center space-x-2 shadow-[0_0_20px_rgba(255,79,216,0.5)] backdrop-blur-xl"
            >
              {reaction === 'wink' && <span>😉 Sassy wink incoming!</span>}
              {reaction === 'sass' && <span>💅 100% Unfiltered Sassy energy</span>}
              {reaction === 'blush' && (
                <span className="flex items-center space-x-1">
                  <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400 animate-bounce" />
                  <span>Aww, blushing cutely...</span>
                </span>
              )}
              {reaction === 'laugh' && (
                <span className="flex items-center space-x-1">
                  <Smile className="w-3.5 h-3.5 text-amber-400" />
                  <span>Haha, you're hilarious!</span>
                </span>
              )}
              {reaction === 'fire' && (
                <span className="flex items-center space-x-1">
                  <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500 animate-pulse" />
                  <span>Spicy comeback loaded!</span>
                </span>
              )}
              {reaction === 'heart' && (
                <span className="flex items-center space-x-1">
                  <Heart className="w-3.5 h-3.5 text-pink-500 fill-pink-500 animate-ping" />
                  <span>Sending sweet vibes ❤️</span>
                </span>
              )}
              {reaction === 'shock' && <span>😲 Oh no you didn't!</span>}
            </motion.div>
          )}
        </AnimatePresence>

        {/* HUD Voice Timer & Status Indicator Beneath Orb */}
        <div className="mt-4 flex flex-col items-center space-y-1.5 text-center">
          {/* Status Label */}
          <div className="flex items-center space-x-2 px-3.5 py-1 rounded-full bg-slate-900/80 border border-white/10 backdrop-blur-md shadow-lg">
            <span
              className={`w-2 h-2 rounded-full ${
                status === 'speaking'
                  ? 'bg-pink-500 animate-ping'
                  : status === 'listening'
                  ? 'bg-cyan-400 animate-pulse'
                  : status === 'thinking'
                  ? 'bg-purple-400 animate-pulse'
                  : status === 'connected'
                  ? 'bg-emerald-400'
                  : status === 'connecting'
                  ? 'bg-amber-400'
                  : 'bg-slate-600'
              }`}
            />
            <span className="text-xs font-mono font-medium tracking-wider uppercase text-slate-200">
              {status === 'disconnected' && 'Idle • Tap to Connect'}
              {status === 'connecting' && 'Connecting to Gemini Live...'}
              {status === 'connected' && 'Online • Listening to room'}
              {status === 'listening' && 'Listening to your voice...'}
              {status === 'speaking' && 'Megha is speaking...'}
              {status === 'thinking' && 'Synthesizing response...'}
              {status === 'error' && 'Connection Error • Tap to retry'}
            </span>
          </div>

          {/* Voice Session Timer */}
          {isConnected && (
            <div className="flex items-center space-x-1.5 text-[11px] font-mono text-slate-400">
              <span className="text-cyan-400 font-bold">REC</span>
              <span>•</span>
              <span className="text-slate-200 tracking-widest">{formatTimer(sessionDuration)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
