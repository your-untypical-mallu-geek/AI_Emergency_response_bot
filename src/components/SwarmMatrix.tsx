import React from 'react';
import {
  Activity,
  CloudLightning,
  Cpu,
  Flame,
  Navigation,
  PackageX,
  ShieldAlert,
  TrendingUp,
  Waves,
} from 'lucide-react';
import type { AgentId, AgentState, ChaosEventType, CounterfactualMetrics } from '../types/swarm';

interface SwarmMatrixProps {
  agentStates: Record<AgentId, AgentState>;
  metrics: CounterfactualMetrics;
  onInjectChaos: (type: ChaosEventType) => void;
  highContrast: boolean;
}

const AGENT_META: Array<{ id: AgentId; role: string; icon: React.ReactNode }> = [
  { id: 'METEO-1', role: 'Weather Sentinel', icon: <CloudLightning className="w-4 h-4" /> },
  { id: 'STOCK-2', role: 'Cold-Chain Broker', icon: <Activity className="w-4 h-4" /> },
  { id: 'ROUTE-3', role: 'Hazard Pathfinder', icon: <Navigation className="w-4 h-4" /> },
  { id: 'DISPATCH-4', role: 'Fleet Orchestrator', icon: <Cpu className="w-4 h-4" /> },
];

export const SwarmMatrix: React.FC<SwarmMatrixProps> = ({
  agentStates,
  metrics,
  onInjectChaos,
  highContrast,
}) => {
  const panelClass = highContrast
    ? 'bg-white/95 text-slate-950 border-slate-400'
    : 'bg-slate-900/85 text-slate-100 border-slate-700/70 backdrop-blur-md';

  const cardClass = highContrast
    ? 'bg-slate-100 border-slate-300'
    : 'bg-slate-950/70 border-slate-800';

  return (
    <aside
      aria-label="Agent Swarm Matrix and Chaos Injector"
      className={`w-72 flex flex-col gap-3 p-3 rounded-xl border shadow-2xl overflow-y-auto max-h-full ${panelClass}`}
    >
      {/* Agent Swarm Matrix */}
      <section aria-labelledby="swarm-matrix-heading">
        <div className="flex items-center justify-between mb-2">
          <h2
            id="swarm-matrix-heading"
            className="font-display text-xs font-bold uppercase tracking-wider text-cyan-400"
          >
            Agent Swarm Matrix
          </h2>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            A2A LIVE
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {AGENT_META.map((agent) => {
            const state = agentStates[agent.id];
            const badgeColor =
              state === 'alert'
                ? 'text-rose-400 bg-rose-500/15 border-rose-500/40'
                : state === 'negotiating'
                  ? 'text-amber-400 bg-amber-500/15 border-amber-500/40'
                  : state === 'executing'
                    ? 'text-cyan-400 bg-cyan-500/15 border-cyan-500/40'
                    : 'text-emerald-400 bg-emerald-500/15 border-emerald-500/40';

            return (
              <div
                key={agent.id}
                className={`flex items-center justify-between px-2.5 py-2 rounded-lg border ${cardClass}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-cyan-400">{agent.icon}</span>
                  <div>
                    <div className="font-mono text-xs font-semibold">{agent.id}</div>
                    <div className="text-[11px] opacity-75">{agent.role}</div>
                  </div>
                </div>
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-mono uppercase rounded border ${badgeColor}`}
                >
                  {state}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Chaos Monkey Live Disaster Injector */}
      <section aria-labelledby="chaos-injector-heading" className="pt-1 border-t border-slate-700/50">
        <div className="flex items-center gap-1.5 mb-2">
          <Flame className="w-3.5 h-3.5 text-rose-400" />
          <h2
            id="chaos-injector-heading"
            className="font-display text-xs font-bold uppercase tracking-wider text-rose-400"
          >
            Chaos Monkey Injector
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onInjectChaos('flash_flood')}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 transition focus:outline-none focus:ring-2 focus:ring-rose-400"
            aria-label="Trigger Flash Flood"
          >
            <Waves className="w-3.5 h-3.5 shrink-0" />
            <span>Flash Flood</span>
          </button>
          <button
            type="button"
            onClick={() => onInjectChaos('bridge_collapse')}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 transition focus:outline-none focus:ring-2 focus:ring-amber-400"
            aria-label="Collapse Bridge"
          >
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>Collapse Bridge</span>
          </button>
          <button
            type="button"
            onClick={() => onInjectChaos('supplier_stockout')}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 border border-orange-500/40 transition focus:outline-none focus:ring-2 focus:ring-orange-400"
            aria-label="Supplier Stockout"
          >
            <PackageX className="w-3.5 h-3.5 shrink-0" />
            <span>Stockout</span>
          </button>
          <button
            type="button"
            onClick={() => onInjectChaos('medical_surge')}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 transition focus:outline-none focus:ring-2 focus:ring-cyan-400"
            aria-label="Medical Surge"
          >
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span>Medical Surge</span>
          </button>
        </div>
      </section>

      {/* Counterfactual AI Swarm vs Manual Dispatch Ledger */}
      <section aria-labelledby="roi-ledger-heading" className="pt-1 border-t border-slate-700/50">
        <div className="flex items-center gap-1.5 mb-2">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          <h2
            id="roi-ledger-heading"
            className="font-display text-xs font-bold uppercase tracking-wider text-emerald-400"
          >
            Swarm vs. Manual ROI
          </h2>
        </div>
        <div className={`p-2.5 rounded-lg border space-y-1.5 text-xs ${cardClass}`}>
          <div className="flex justify-between">
            <span className="opacity-75">Time Saved:</span>
            <span className="font-mono font-bold text-emerald-400">
              +{metrics.responseTimeSavedMinutes.toFixed(1)} min
            </span>
          </div>
          <div className="flex justify-between">
            <span className="opacity-75">Spoilage Prevented:</span>
            <span className="font-mono font-bold text-cyan-400">
              {metrics.spoilagePreventedPercent.toFixed(1)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="opacity-75">Hazards Avoided:</span>
            <span className="font-mono font-bold text-amber-400">
              {metrics.hazardExposureAvoidedCount}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="opacity-75">Deliveries Done:</span>
            <span className="font-mono font-bold">{metrics.deliveriesCompleted}</span>
          </div>
        </div>
      </section>
    </aside>
  );
};
