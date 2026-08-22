import React from 'react';
import { Youtube, Music, Search, Globe, Github, Newspaper, BookOpen, ExternalLink } from 'lucide-react';

interface ActionDeckProps {
  onOpenSite: (url: string, name: string) => void;
}

const siteShortcuts = [
  { id: 'youtube', name: 'YouTube', url: 'https://youtube.com', icon: Youtube, color: 'text-red-500 bg-red-500/10 border-red-500/20' },
  { id: 'spotify', name: 'Spotify', url: 'https://open.spotify.com', icon: Music, color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' },
  { id: 'google', name: 'Google', url: 'https://google.com', icon: Search, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  { id: 'x', name: 'X / Twitter', url: 'https://x.com', icon: Globe, color: 'text-slate-200 bg-slate-500/10 border-slate-500/20' },
  { id: 'github', name: 'GitHub', url: 'https://github.com', icon: Github, color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
  { id: 'news', name: 'Google News', url: 'https://news.google.com', icon: Newspaper, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  { id: 'wiki', name: 'Wikipedia', url: 'https://wikipedia.org', icon: BookOpen, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20' },
];

export const ActionDeck: React.FC<ActionDeckProps> = ({ onOpenSite }) => {
  return (
    <div className="w-full max-w-xl mx-auto px-4 py-2">
      <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-xl">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            Voice Browser Tools <ExternalLink className="w-3.5 h-3.5 text-pink-400" />
          </span>
          <span className="text-[11px] text-slate-500">Say "Open [App]" to Megha</span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {siteShortcuts.map((site) => {
            const IconComponent = site.icon;
            return (
              <button
                key={site.id}
                onClick={() => onOpenSite(site.url, site.name)}
                className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-pink-500/40 flex flex-col items-center justify-center space-y-1 transition group cursor-pointer"
                title={`Ask Megha to open ${site.name}`}
              >
                <div className={`p-2 rounded-lg border ${site.color} group-hover:scale-110 transition`}>
                  <IconComponent className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-medium text-slate-300 truncate w-full text-center">
                  {site.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
