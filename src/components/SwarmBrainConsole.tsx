import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import type { A2AMessage } from '../types/swarm';

interface SwarmBrainConsoleProps {
  messages: A2AMessage[];
  highContrast: boolean;
}

export const SwarmBrainConsole: React.FC<SwarmBrainConsoleProps> = ({
  messages,
  highContrast,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const panelClass = highContrast
    ? 'bg-white/95 text-slate-950 border-slate-400'
    : 'bg-slate-900/90 text-slate-100 border-slate-700/70 backdrop-blur-md';

  return (
    <section
      aria-label="Swarm Brain A2A Console"
      className={`rounded-xl border shadow-2xl overflow-hidden transition-all ${panelClass}`}
    >
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-700/60">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-cyan-400" />
          <h2 className="font-display text-xs font-bold uppercase tracking-wider text-cyan-400">
            Swarm Brain A2A Console
          </h2>
          <span className="text-[11px] font-mono opacity-70">({messages.length} events)</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? 'Expand Swarm Brain Console' : 'Collapse Swarm Brain Console'}
          aria-expanded={!collapsed}
          className="p-1 rounded hover:bg-slate-800/60 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {!collapsed && (
        <div
          aria-live="polite"
          className="h-36 overflow-y-auto p-2.5 space-y-1.5 font-mono text-xs"
        >
          {messages.slice(0, 30).map((msg) => {
            const time = new Date(msg.timestamp).toLocaleTimeString([], {
              hour12: false,
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            const priorityClass =
              msg.priority === 'critical'
                ? 'text-rose-400'
                : msg.priority === 'high'
                  ? 'text-amber-400'
                  : 'text-cyan-400';

            return (
              <div key={msg.id} className="flex items-start gap-2 leading-relaxed">
                <span className="opacity-50 shrink-0">[{time}]</span>
                <span className={`font-bold shrink-0 ${priorityClass}`}>
                  {msg.from}→{msg.to}
                </span>
                <span className="opacity-65 shrink-0">[{msg.topic}]</span>
                <span className="break-words">{msg.content}</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
