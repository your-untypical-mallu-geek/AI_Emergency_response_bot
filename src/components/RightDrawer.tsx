import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Package,
  Snowflake,
  Truck,
} from 'lucide-react';
import type { HazardZone, Supplier, Vehicle } from '../types/swarm';
import { buildGoogleMapsDeepLink } from '../engine/geo';

interface RightDrawerProps {
  vehicles: Vehicle[];
  suppliers: Supplier[];
  hazards: HazardZone[];
  highContrast: boolean;
}

type TabKey = 'fleet' | 'suppliers' | 'hazards';

export const RightDrawer: React.FC<RightDrawerProps> = ({
  vehicles,
  suppliers,
  hazards,
  highContrast,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('fleet');
  const [collapsed, setCollapsed] = useState(false);

  const glassClass = highContrast ? 'macos-glass text-slate-900' : 'macos-glass-dark text-slate-50';
  const cardClass = highContrast ? 'macos-card' : 'macos-card-dark';
  const segmentBg = highContrast ? 'bg-slate-200/75' : 'bg-slate-950/60';
  const segmentActive = highContrast
    ? 'bg-white text-slate-900 shadow-sm'
    : 'bg-slate-800 text-cyan-400 shadow-sm';

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        aria-label="Expand Fleet and Logistics Drawer"
        className={`h-10 w-10 flex items-center justify-center transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-cyan-400 ${glassClass}`}
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
    );
  }

  return (
    <aside
      aria-label="Fleet, Suppliers, and Hazards Drawer"
      className={`relative w-72 flex flex-col overflow-hidden max-h-full transition-all duration-200 ${glassClass}`}
    >
      <div className="macos-noise pointer-events-none absolute inset-0 opacity-[0.03] rounded-[20px]" />

      {/* Header + Apple-style Pill Segmented Control */}
      <div className="relative p-3 pb-2 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xs font-bold uppercase tracking-wider">
            Logistics &amp; Fleet
          </h2>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse Fleet and Logistics Drawer"
            className="p-1 rounded-full hover:bg-slate-500/20 transition focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <nav
          aria-label="Drawer tabs"
          className={`grid grid-cols-3 p-1 rounded-full ${segmentBg}`}
        >
          {(
            [
              { key: 'fleet', label: 'Fleet', icon: <Truck className="w-3 h-3" /> },
              { key: 'suppliers', label: 'Depots', icon: <Package className="w-3 h-3" /> },
              { key: 'hazards', label: 'Hazards', icon: <AlertTriangle className="w-3 h-3" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center justify-center gap-1 py-1 rounded-full text-[11px] font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                activeTab === tab.key ? segmentActive : 'opacity-70 hover:opacity-100'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="relative px-3 pb-3 overflow-y-auto space-y-2 flex-1">
        {activeTab === 'fleet' &&
          vehicles.map((v) => {
            const viabilityPct = v.cargo
              ? Math.max(
                  0,
                  Math.round((v.cargo.viabilitySeconds / v.cargo.maxViabilitySeconds) * 100)
                )
              : null;

            return (
              <div
                key={v.id}
                className={`p-2.5 rounded-2xl border space-y-1.5 transition-all duration-200 ${cardClass}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Truck className="w-3.5 h-3.5 text-cyan-500" />
                    <span className="font-mono text-xs font-bold">{v.callsign}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono uppercase rounded-full ${
                      v.status === 'en_route'
                        ? 'bg-cyan-100/90 text-cyan-900 font-semibold'
                        : v.status === 'rerouting'
                          ? 'bg-amber-100/90 text-amber-900 font-semibold'
                          : v.status === 'delivered'
                            ? 'bg-emerald-100/90 text-emerald-900 font-semibold'
                            : 'bg-slate-200/90 text-slate-700 font-semibold'
                    }`}
                  >
                    {v.status === 'idle' ? 'STANDBY RESERVE' : v.status.replace('_', ' ')}
                  </span>
                </div>
                {v.status === 'idle' && (
                  <div className="text-[10px] opacity-75">Ready for Surge</div>
                )}

                {v.cargo && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1 opacity-85">
                        {v.cargo.coldChainRequired && <Snowflake className="w-3 h-3 text-cyan-400" />}
                        Medicine freshness: {viabilityPct}%
                      </span>
                      <span className="font-mono text-[10px] opacity-80">
                        {Math.floor(v.cargo.viabilitySeconds / 60)}m left
                      </span>
                    </div>
                    <div className="w-full h-1 bg-slate-500/20 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          (viabilityPct ?? 0) > 60
                            ? 'bg-emerald-500'
                            : (viabilityPct ?? 0) > 30
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                        }`}
                        style={{ width: `${viabilityPct ?? 0}%` }}
                      />
                    </div>
                  </div>
                )}

                {v.route.length >= 2 && (
                  <a
                    href={buildGoogleMapsDeepLink(v.route)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-500 hover:underline focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded"
                  >
                    <span>Navigate Safe Route in Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            );
          })}

        {activeTab === 'suppliers' &&
          suppliers.map((s) => (
            <div key={s.id} className={`p-2.5 rounded-2xl border space-y-1 ${cardClass}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold truncate pr-2">{s.name}</span>
                <span
                  className={`px-2 py-0.5 text-[10px] font-mono rounded-full shrink-0 ${
                    s.online ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'
                  }`}
                >
                  {s.online ? 'ONLINE' : 'STOCKOUT'}
                </span>
              </div>
              <div className="text-[11px] font-mono opacity-75">
                Insulin: {s.inventory.insulin_plasma} · Trauma: {s.inventory.trauma_kits}
              </div>
            </div>
          ))}

        {activeTab === 'hazards' &&
          hazards.map((h) => (
            <div key={h.id} className={`p-2.5 rounded-2xl border space-y-1 ${cardClass}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-rose-500 truncate pr-2">{h.name}</span>
                <span className="px-2 py-0.5 text-[10px] font-mono uppercase rounded-full bg-rose-500/15 text-rose-500 shrink-0">
                  {h.severity}
                </span>
              </div>
              <div className="text-[11px] opacity-75">
                {h.type.replace('_', ' ')} · {h.radiusMeters}m
              </div>
            </div>
          ))}
      </div>
    </aside>
  );
};
