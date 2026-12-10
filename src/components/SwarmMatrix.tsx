import React, { useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  CloudLightning,
  Cpu,
  Navigation,
  TrendingUp,
} from 'lucide-react';
import type { AgentId, AgentState, CounterfactualMetrics } from '../types/swarm';

interface SwarmMatrixProps {
  agentStates: Record<AgentId, AgentState>;
  metrics: CounterfactualMetrics;
  highContrast: boolean;
}

const AGENT_META: Array<{ id: AgentId; name: string; role: string; icon: React.ReactNode }> = [
  {
    id: 'METEO-1',
    name: 'Weather Watcher',
    role: 'Spots floods & storms',
    icon: <CloudLightning className="w-4 h-4" />,
  },
  {
    id: 'STOCK-2',
    name: 'Supply Manager',
    role: 'Finds water & medicine',
    icon: <Activity className="w-4 h-4" />,
  },
  {
    id: 'ROUTE-3',
    name: 'Safe GPS',
    role: 'Draws routes around danger',
    icon: <Navigation className="w-4 h-4" />,
  },
  {
    id: 'DISPATCH-4',
    name: 'Fleet Boss',
    role: 'Sends trucks & drones',
    icon: <Cpu className="w-4 h-4" />,
  },
];

export const SwarmMatrix: React.FC<SwarmMatrixProps> = ({
  agentStates,
  metrics,
  highContrast,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const glassClass = highContrast ? 'macos-glass text-slate-900' : 'macos-glass-dark text-slate-50';
  const cardClass = highContrast ? 'macos-card' : 'macos-card-dark';

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        aria-label="Expand Agent Swarm Matrix"
        className={`h-10 w-10 flex items-center justify-center transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-cyan-400 ${glassClass}`}
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    );
  }

  return (
    <aside
      aria-label="Agent Swarm Matrix"
      className={`relative w-64 flex flex-col gap-2 p-3 transition-all duration-200 ${glassClass}`}
    >
      <div className="macos-noise pointer-events-none absolute inset-0 opacity-[0.03] rounded-[20px]" />

      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <h2 className="font-display text-xs font-bold uppercase tracking-wider">
            Agent Swarm Matrix
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Collapse Agent Swarm Matrix"
          className="p-1 rounded-full hover:bg-slate-500/20 transition focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      <div className="relative grid grid-cols-1 gap-1.5">
        {AGENT_META.map((agent) => {
          const state = agentStates[agent.id];
          const pillClass =
            state === 'alert'
              ? 'text-rose-900 bg-rose-100/90 font-semibold'
              : state === 'negotiating'
                ? 'text-amber-900 bg-amber-100/90 font-semibold'
                : state === 'executing'
                  ? 'text-cyan-800 bg-cyan-100/90 font-semibold'
                  : 'text-emerald-800 bg-emerald-100/90 font-semibold';

          return (
            <div
              key={agent.id}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-2xl transition-all duration-200 ${cardClass}`}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-cyan-500">{agent.icon}</span>
                <div>
                  <div className="text-xs font-semibold">{agent.name}</div>
                  <div className="text-[11px] opacity-70">{agent.role}</div>
                </div>
              </div>
              <span className={`px-2 py-0.5 text-[10px] font-mono uppercase rounded-full ${pillClass}`}>
                {state}
              </span>
            </div>
          );
        })}
      </div>

      <section
        aria-labelledby="roi-ledger-heading"
        className={`relative p-3 rounded-2xl border space-y-1.5 text-xs ${cardClass}`}
      >
        <div className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-emerald-500">
          <TrendingUp className="w-3.5 h-3.5" />
          <h3 id="roi-ledger-heading">AI vs. Manual</h3>
        </div>
        <div className="flex justify-between">
          <span className="opacity-75">Time Saved</span>
          <span className="font-mono font-bold text-emerald-700">
            +{metrics.responseTimeSavedMinutes.toFixed(1)} mins
          </span>
        </div>
        <div className="text-[10px] opacity-70">
          Manual direct: {metrics.manualAvgEtaMinutes.toFixed(1)}m (flooded) vs. AI safe:{' '}
          {metrics.swarmAvgEtaMinutes.toFixed(1)}m
        </div>
        <div className="flex justify-between">
          <span className="opacity-75">Spoilage Prevented</span>
          <span className="font-mono font-bold text-cyan-500">
            {metrics.spoilagePreventedPercent.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between">
          <span className="opacity-75">Hazards Avoided</span>
          <span className="font-mono font-bold text-amber-500">
            {metrics.hazardExposureAvoidedCount}
          </span>
        </div>
      </section>
    </aside>
  );
};
