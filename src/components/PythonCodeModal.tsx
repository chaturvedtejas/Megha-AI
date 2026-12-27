import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Terminal, Copy, Check, Code, Server, Mic, Sparkles, Settings as SettingsIcon, X } from 'lucide-react';

// The real files, so this window always shows the current code
import mainPyCode from '../../python/main.py?raw';
import websocketPyCode from '../../python/api/websocket.py?raw';
import cliVoiceCode from '../../python/client_cli.py?raw';
import personaCode from '../../python/prompts/persona.py?raw';
import requirementsCode from '../../python/requirements.txt?raw';

interface PythonCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PythonCodeModal: React.FC<PythonCodeModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'main' | 'ws' | 'cli' | 'persona' | 'reqs'>('main');
  const [copied, setCopied] = useState(false);

  const getCode = () => {
    switch (activeTab) {
      case 'main':
        return mainPyCode;
      case 'ws':
        return websocketPyCode;
      case 'cli':
        return cliVoiceCode;
      case 'persona':
        return personaCode;
      case 'reqs':
        return requirementsCode;
      default:
        return mainPyCode;
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getCode());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl p-5 text-slate-100 shadow-2xl flex flex-col max-h-[85vh] relative"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                  <Terminal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white flex items-center gap-1.5">
                    Megha AI Modular Python Architecture 🐍
                  </h3>
                  <p className="text-xs text-slate-400">
                    FastAPI, WebSockets, google-genai Live SDK, & Desktop Voice Client
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center justify-between mt-3 mb-3 gap-2 overflow-x-auto pb-1">
              <div className="flex space-x-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800 text-xs shrink-0">
                <button
                  onClick={() => setActiveTab('main')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'main'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Server className="w-3.5 h-3.5" />
                  <span>main.py</span>
                </button>
                <button
                  onClick={() => setActiveTab('ws')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'ws'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>websocket.py</span>
                </button>
                <button
                  onClick={() => setActiveTab('cli')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'cli'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>client_cli.py</span>
                </button>
                <button
                  onClick={() => setActiveTab('persona')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'persona'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>persona.py</span>
                </button>
                <button
                  onClick={() => setActiveTab('reqs')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'reqs'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <SettingsIcon className="w-3.5 h-3.5" />
                  <span>requirements.txt</span>
                </button>
              </div>

              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center space-x-1.5 transition cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>

            {/* Code Body */}
            <div className="flex-1 overflow-auto bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-slate-300 leading-relaxed max-h-[50vh]">
              <pre className="whitespace-pre-wrap">{getCode()}</pre>
            </div>

            {/* Footer */}
            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>All files saved under <code className="text-amber-300 font-bold">/python/</code> directory</span>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-pink-500 font-semibold text-white cursor-pointer hover:opacity-95"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
