import React, { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  PackageX,
  ShieldAlert,
  Terminal,
  Waves,
} from 'lucide-react';
import type { A2AMessage, ChaosEventType } from '../types/swarm';

interface SwarmBrainConsoleProps {
  messages: A2AMessage[];
  onInjectChaos: (type: ChaosEventType) => void;
  highContrast: boolean;
}

export const SwarmBrainConsole: React.FC<SwarmBrainConsoleProps> = ({
  messages,
  onInjectChaos,
  highContrast,
}) => {
  const [expanded, setExpanded] = useState(false);

  const glassClass = highContrast ? 'macos-glass text-slate-900' : 'macos-glass-dark text-slate-100';
  const latest = messages[0];

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Expandable Swarm Brain Popover Drawer */}
      {expanded && (
        <section
          aria-label="Live AI Team Chat"
          className={`w-[min(92vw,720px)] p-3.5 transition-all duration-200 ${glassClass}`}
        >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-500/20">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-500" />
              <h2 className="font-display text-xs font-bold uppercase tracking-wider">
                Live AI Team Chat
              </h2>
              <span className="text-[11px] opacity-70">Watch the 4 AIs coordinate</span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Collapse Swarm Brain Console"
              className="p-1 rounded-full hover:bg-slate-500/20 focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
          <div
            aria-live="polite"
            className="h-40 overflow-y-auto space-y-1.5 font-mono text-xs pr-1"
          >
            {messages.slice(0, 30).map((msg) => {
              const priorityClass =
                msg.priority === 'critical'
                  ? 'text-rose-500'
                  : msg.priority === 'high'
                    ? 'text-amber-500'
                    : 'text-cyan-500';
              return (
                <div key={msg.id} className="flex items-start gap-2 leading-relaxed">
                  <span className={`font-bold shrink-0 ${priorityClass}`}>
                    {msg.from}→{msg.to}
                  </span>
                  <span className="break-words opacity-90">{msg.content}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Compact macOS Dock Bar */}
      <div
        role="toolbar"
        aria-label="Test an Emergency and Live AI Team Chat"
        className={`relative flex items-center gap-2 px-3 py-2 max-w-[95vw] transition-all duration-200 ${glassClass}`}
      >
        <div className="macos-noise pointer-events-none absolute inset-0 opacity-[0.03] rounded-[20px]" />

        {/* Chaos Injector Quick Buttons */}
        <div className="relative flex items-center gap-1.5 pr-2 border-r border-slate-500/25">
          <button
            type="button"
            onClick={() => onInjectChaos('flash_flood')}
            aria-label="Trigger Flash Flood"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <Waves className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Flood</span>
          </button>
          <button
            type="button"
            onClick={() => onInjectChaos('bridge_collapse')}
            aria-label="Collapse Bridge"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Bridge</span>
          </button>
          <button
            type="button"
            onClick={() => onInjectChaos('supplier_stockout')}
            aria-label="Supplier Stockout"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-orange-500/15 hover:bg-orange-500/25 text-orange-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            <PackageX className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Stockout</span>
          </button>
          <button
            type="button"
            onClick={() => onInjectChaos('medical_surge')}
            aria-label="Medical Surge"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Surge</span>
          </button>
        </div>

        {/* Live 1-Line Swarm Brain Ticker */}
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-label="Toggle Live AI Team Chat"
          className="relative flex items-center gap-2 px-2 py-1 rounded-full hover:bg-slate-500/15 transition-all duration-200 max-w-[280px] sm:max-w-[360px] focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <Terminal className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
          <span aria-live="polite" className="font-mono text-[11px] truncate">
            {latest ? `${latest.from}: ${latest.content}` : 'Swarm Brain ready'}
          </span>
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 shrink-0 opacity-70" />
          )}
        </button>
      </div>
    </div>
  );
};
