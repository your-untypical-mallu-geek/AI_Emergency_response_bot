import React, { useState } from 'react';
import { HelpCircle, Map, PlayCircle, Sparkles, X } from 'lucide-react';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

type HelpTab = 'how' | 'legend' | 'demos';

export const HelpModal: React.FC<HelpModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<HelpTab>('how');

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-xl macos-glass-dark text-slate-100 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-cyan-400" />
            <h2 id="help-modal-title" className="font-display text-sm font-bold tracking-wide">
              AEGIS-SWARM Quick Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Help Guide"
            className="p-1.5 rounded-full hover:bg-white/10 transition focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Apple-style Pill Segmented Control */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-3 p-1 rounded-full bg-slate-950/60">
            {(
              [
                { key: 'how', label: 'How It Works', icon: <Sparkles className="w-3.5 h-3.5" /> },
                { key: 'legend', label: 'Map Legend', icon: <Map className="w-3.5 h-3.5" /> },
                { key: 'demos', label: 'Try 3 Demos', icon: <PlayCircle className="w-3.5 h-3.5" /> },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
                  tab === item.key
                    ? 'bg-slate-800 text-cyan-400 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 space-y-3 text-xs leading-relaxed max-h-[65vh] overflow-y-auto">
          {tab === 'how' && (
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-slate-950/50 border border-white/10">
                <div className="font-semibold text-cyan-400 mb-1">
                  1. AI watches weather &amp; roads
                </div>
                <p className="text-slate-300">
                  <strong>Weather Watcher</strong> &amp; <strong>Safe GPS</strong> continuously scan
                  for flash floods, collapsed bridges, and storm cells.
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950/50 border border-white/10">
                <div className="font-semibold text-emerald-400 mb-1">
                  2. Finds nearby warehouses
                </div>
                <p className="text-slate-300">
                  <strong>Supply Manager</strong> checks regional depots for insulin, trauma kits,
                  clean water, and food rations.
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950/50 border border-white/10">
                <div className="font-semibold text-amber-400 mb-1">
                  3. Sends trucks &amp; drones on safe roads before medicine spoils
                </div>
                <p className="text-slate-300">
                  <strong>Fleet Boss</strong> dispatches the fastest safe unit—prioritizing drones
                  for temperature-sensitive medicine.
                </p>
              </div>
            </div>
          )}

          {tab === 'legend' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-950/50 border border-white/10">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 shrink-0" />
                <span>Green Pin = Supply Warehouse</span>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-950/50 border border-white/10">
                <span className="w-3.5 h-3.5 rounded-full bg-rose-500 shrink-0" />
                <span>Red/Orange Pin = Shelter Needing Help</span>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-950/50 border border-white/10">
                <span className="w-3.5 h-3.5 rounded bg-rose-500/40 border border-rose-500 shrink-0" />
                <span>Red Zone = Flood / Danger Area</span>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-950/50 border border-white/10">
                <span className="w-5 h-1 bg-cyan-400 rounded shrink-0" />
                <span>Blue Line = Safe Delivery Route</span>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-950/50 border border-white/10 sm:col-span-2">
                <span className="w-3.5 h-3.5 rounded-full bg-sky-600 shrink-0" />
                <span>Moving Icons = Live Relief Trucks &amp; Medical Drones</span>
              </div>
            </div>
          )}

          {tab === 'demos' && (
            <div className="space-y-2.5">
              <div className="p-3 rounded-2xl bg-slate-950/50 border border-white/10">
                <div className="font-semibold text-rose-400 mb-0.5">
                  Demo 1: Click &ldquo;Flood&rdquo; in the bottom dock
                </div>
                <p className="text-slate-300">
                  Watch the 4 AIs coordinate in <strong>Live AI Team Chat</strong> and reroute
                  vehicles onto safe dry roads in under a second.
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950/50 border border-white/10">
                <div className="font-semibold text-cyan-400 mb-0.5">
                  Demo 2: Click &ldquo;Offline Radio Mode&rdquo;
                </div>
                <p className="text-slate-300">
                  See how drivers receive compressed 160-character radio/SMS orders even when cell
                  towers are down.
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950/50 border border-white/10">
                <div className="font-semibold text-emerald-400 mb-0.5">
                  Demo 3: Check &ldquo;AI vs. Manual&rdquo;
                </div>
                <p className="text-slate-300">
                  See how many minutes and how much cold-chain medicine the AI swarm saved compared
                  to manual dispatch.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
