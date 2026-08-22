import React from 'react';
import { Youtube, Music, Search, Globe, Github, Newspaper, BookOpen, Sparkles, ExternalLink } from 'lucide-react';
import { motion } from 'motion/react';

interface ActionDeckProps {
  onOpenSite: (url: string, name: string) => void;
}

const siteShortcuts = [
  {
    id: 'youtube',
    name: 'YouTube',
    url: 'https://youtube.com',
    icon: Youtube,
    glow: 'rgba(239, 68, 68, 0.4)',
    color: 'text-red-400 bg-red-500/10 border-red-500/30',
  },
  {
    id: 'spotify',
    name: 'Spotify',
    url: 'https://open.spotify.com',
    icon: Music,
    glow: 'rgba(16, 185, 129, 0.4)',
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    id: 'google',
    name: 'Google',
    url: 'https://google.com',
    icon: Search,
    glow: 'rgba(61, 169, 252, 0.4)',
    color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  },
  {
    id: 'github',
    name: 'GitHub',
    url: 'https://github.com',
    icon: Github,
    glow: 'rgba(168, 85, 247, 0.4)',
    color: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
  },
  {
    id: 'wiki',
    name: 'Wikipedia',
    url: 'https://wikipedia.org',
    icon: BookOpen,
    glow: 'rgba(255, 79, 216, 0.4)',
    color: 'text-pink-400 bg-pink-500/10 border-pink-500/30',
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    url: 'https://x.com',
    icon: Globe,
    glow: 'rgba(148, 163, 184, 0.4)',
    color: 'text-slate-300 bg-slate-500/10 border-slate-500/30',
  },
  {
    id: 'news',
    name: 'News',
    url: 'https://news.google.com',
    icon: Newspaper,
    glow: 'rgba(245, 158, 11, 0.4)',
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  },
];

export const ActionDeck: React.FC<ActionDeckProps> = ({ onOpenSite }) => {
  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-2 relative z-20">
      <div className="p-3.5 sm:p-4 rounded-3xl bg-[#050816]/75 border border-white/10 backdrop-blur-2xl shadow-[0_16px_36px_rgba(0,0,0,0.6)]">
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-3.5 h-3.5 text-[#FF4FD8]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
              Voice Automated Actions
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">
            Say "Open [App]" to trigger
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {siteShortcuts.map((site) => {
            const IconComponent = site.icon;
            return (
              <motion.button
                key={site.id}
                onClick={() => onOpenSite(site.url, site.name)}
                whileHover={{ scale: 1.08, y: -2 }}
                whileTap={{ scale: 0.94 }}
                className="p-2.5 rounded-2xl bg-[#0a0f2c]/80 border border-white/8 hover:border-white/25 flex flex-col items-center justify-center space-y-1.5 transition-all group cursor-pointer relative overflow-hidden"
                title={`Ask Megha to open ${site.name}`}
              >
                <div
                  className={`p-2 rounded-xl border ${site.color} transition-all duration-300 group-hover:shadow-[0_0_15px_var(--glow)]`}
                  style={{ '--glow': site.glow } as React.CSSProperties}
                >
                  <IconComponent className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-medium text-slate-300 truncate w-full text-center group-hover:text-white">
                  {site.name}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
