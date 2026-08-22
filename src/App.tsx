import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ConnectionStatus, ThemeColor, ToolExecutionEvent, VisualReactionMood } from './types';
import { LiveSessionManager } from './utils/liveSession';
import { Header } from './components/Header';
import { BackgroundCosmos } from './components/BackgroundCosmos';
import { AuraVisualizer } from './components/AuraVisualizer';
import { Controls } from './components/Controls';
import { ActionDeck } from './components/ActionDeck';
import { ToolNotificationToast } from './components/ToolNotificationToast';
import { InfoModal } from './components/InfoModal';
import { PythonCodeModal } from './components/PythonCodeModal';
import { Sparkles, AlertCircle } from 'lucide-react';

export default function App() {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [inputVolume, setInputVolume] = useState<number>(0);
  const [outputVolume, setOutputVolume] = useState<number>(0);
  const [themeColor, setThemeColor] = useState<ThemeColor>('neon-pink');
  const [reaction, setReaction] = useState<VisualReactionMood>('idle');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [toolEvents, setToolEvents] = useState<ToolExecutionEvent[]>([]);
  const [isInfoOpen, setIsInfoOpen] = useState<boolean>(false);
  const [isPythonModalOpen, setIsPythonModalOpen] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastTranscription, setLastTranscription] = useState<string>('');
  const [sessionDuration, setSessionDuration] = useState<number>(0);

  const sessionRef = useRef<LiveSessionManager | null>(null);
  const reactionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Track session duration in seconds when active
  useEffect(() => {
    const isActive =
      status === 'connected' || status === 'listening' || status === 'speaking' || status === 'thinking';

    if (isActive) {
      durationIntervalRef.current = setInterval(() => {
        setSessionDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (durationIntervalRef.current) clearInterval(durationIntervalRef.current);
      setSessionDuration(0);
    }

    return () => {
      if (durationIntervalRef.current) clearInterval(durationIntervalRef.current);
    };
  }, [status]);

  // Auto-clear visual reaction badge after 4.5 seconds
  const triggerReaction = useCallback((mood: VisualReactionMood) => {
    setReaction(mood);
    if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    reactionTimerRef.current = setTimeout(() => {
      setReaction('idle');
    }, 4500);
  }, []);

  // Initialize LiveSessionManager
  useEffect(() => {
    sessionRef.current = new LiveSessionManager({
      onStatusChange: (newStatus) => {
        setStatus(newStatus);
        if (newStatus === 'connected' || newStatus === 'listening' || newStatus === 'speaking') {
          setErrorMessage(null);
        }
      },
      onVolumeChange: (inVol, outVol) => {
        setInputVolume(inVol);
        setOutputVolume(outVol);
      },
      onToolExecution: (event) => {
        setToolEvents((prev) => [event, ...prev.slice(0, 4)]);
      },
      onThemeChange: (newTheme) => {
        setThemeColor(newTheme);
      },
      onVisualReaction: (mood) => {
        triggerReaction(mood);
      },
      onError: (msg) => {
        setErrorMessage(msg);
      },
      onTranscription: (text) => {
        setLastTranscription(text);
      },
    });

    return () => {
      if (sessionRef.current) {
        sessionRef.current.disconnect();
      }
    };
  }, [triggerReaction]);

  // Connect / Disconnect Toggle
  const handleToggleConnect = async () => {
    if (!sessionRef.current) return;

    if (status === 'disconnected' || status === 'error') {
      setErrorMessage(null);
      await sessionRef.current.connect();
    } else {
      sessionRef.current.disconnect();
    }
  };

  // Mute / Unmute Toggle
  const handleToggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    if (sessionRef.current) {
      sessionRef.current.setMuted(nextMute);
    }
  };

  // Quick Voice Prompt trigger
  const handleSendQuickPrompt = (promptText: string) => {
    if (status === 'disconnected' || status === 'error') {
      handleToggleConnect().then(() => {
        setTimeout(() => {
          if (sessionRef.current) {
            sessionRef.current.sendTextMessage(promptText);
          }
        }, 1200);
      });
    } else if (sessionRef.current) {
      sessionRef.current.sendTextMessage(promptText);
    }
  };

  // Direct Website Open action
  const handleOpenSite = (url: string, name: string) => {
    handleSendQuickPrompt(`Please open ${name} at ${url} for me.`);
  };

  const handleDismissToolEvent = (id: string) => {
    setToolEvents((prev) => prev.filter((e) => e.id !== id));
  };

  // Active audio intensity for background cosmos reactivity
  const activeIntensity = Math.max(inputVolume, outputVolume);

  return (
    <div className="min-h-screen bg-[#050816] text-slate-100 flex flex-col justify-between select-none relative overflow-x-hidden font-sans">
      {/* Interactive Cosmos Background with Constellations & Ambient Auroras */}
      <BackgroundCosmos
        status={status}
        themeColor={themeColor}
        activeIntensity={activeIntensity}
      />

      {/* Futuristic Glass Header Bar */}
      <Header
        status={status}
        themeColor={themeColor}
        onThemeChange={(col) => setThemeColor(col)}
        onOpenInfoModal={() => setIsInfoOpen(true)}
        onOpenPythonModal={() => setIsPythonModalOpen(true)}
      />

      {/* Tool Notifications Overlay */}
      <ToolNotificationToast events={toolEvents} onDismiss={handleDismissToolEvent} />

      {/* Main Voice Assistant Hero Stage */}
      <main className="flex-1 flex flex-col items-center justify-center p-2 sm:p-4 relative z-10 my-1 sm:my-3">
        {/* Error Banner */}
        {errorMessage && (
          <div className="w-full max-w-sm mb-3 px-4 py-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2 shadow-xl backdrop-blur-md">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="flex-1 font-medium">{errorMessage}</span>
          </div>
        )}

        {/* Central Glowing Orb & Liquid Wave Simulation Hero */}
        <AuraVisualizer
          status={status}
          inputVolume={inputVolume}
          outputVolume={outputVolume}
          themeColor={themeColor}
          reaction={reaction}
          onMicClick={handleToggleConnect}
          sessionDuration={sessionDuration}
        />

        {/* Subtitle / Dynamic Futuristic Tagline */}
        <div className="mt-2 text-center max-w-md px-4">
          <p className="text-xs sm:text-sm font-medium text-slate-300 flex items-center justify-center gap-1.5 tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-[#FF4FD8]" />
            {status === 'disconnected' && 'Tap the orb or Start Voice Chat to speak with Megha'}
            {status === 'connecting' && 'Opening real-time full-duplex WebSocket stream...'}
            {status === 'connected' && 'Megha is listening. Go ahead and say hi babe!'}
            {status === 'listening' && 'Listening to your voice in real time...'}
            {status === 'speaking' && 'Megha is responding with voice audio...'}
            {status === 'thinking' && 'Synthesizing response and executing tools...'}
          </p>
        </div>
      </main>

      {/* Website Action Deck Shortcuts (Glowing Glass Icons) */}
      <ActionDeck onOpenSite={handleOpenSite} />

      {/* Bottom Floating Controls Bar */}
      <Controls
        status={status}
        isMuted={isMuted}
        onToggleConnect={handleToggleConnect}
        onToggleMute={handleToggleMute}
        onSendQuickPrompt={handleSendQuickPrompt}
        lastTranscription={lastTranscription}
        inputVolume={inputVolume}
      />

      {/* Information Modal */}
      <InfoModal isOpen={isInfoOpen} onClose={() => setIsInfoOpen(false)} />

      {/* Python Code & Architecture Modal */}
      <PythonCodeModal isOpen={isPythonModalOpen} onClose={() => setIsPythonModalOpen(false)} />
    </div>
  );
}
