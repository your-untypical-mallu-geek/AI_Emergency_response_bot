import React, { useState } from 'react';
import { AlertTriangle, ExternalLink, Package, Snowflake, Truck } from 'lucide-react';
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

  const panelClass = highContrast
    ? 'bg-white/95 text-slate-950 border-slate-400'
    : 'bg-slate-900/85 text-slate-100 border-slate-700/70 backdrop-blur-md';

  const cardClass = highContrast
    ? 'bg-slate-100 border-slate-300'
    : 'bg-slate-950/70 border-slate-800';

  return (
    <aside
      aria-label="Fleet, Suppliers, and Hazards Drawer"
      className={`w-80 flex flex-col rounded-xl border shadow-2xl overflow-hidden max-h-full ${panelClass}`}
    >
      {/* Tabs */}
      <nav aria-label="Drawer tabs" className="grid grid-cols-3 border-b border-slate-700/60">
        {(
          [
            { key: 'fleet', label: 'Fleet', icon: <Truck className="w-3.5 h-3.5" /> },
            { key: 'suppliers', label: 'Depots', icon: <Package className="w-3.5 h-3.5" /> },
            { key: 'hazards', label: 'Hazards', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-display font-semibold uppercase tracking-wider transition focus:outline-none focus:ring-2 focus:ring-inset focus:ring-cyan-400 ${
              activeTab === tab.key
                ? 'text-cyan-400 border-b-2 border-cyan-400 bg-cyan-500/10'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Content */}
      <div className="p-3 overflow-y-auto space-y-2.5 flex-1">
        {activeTab === 'fleet' &&
          vehicles.map((v) => {
            const viabilityPct = v.cargo
              ? Math.max(
                  0,
                  Math.round((v.cargo.viabilitySeconds / v.cargo.maxViabilitySeconds) * 100)
                )
              : null;

            return (
              <div key={v.id} className={`p-2.5 rounded-lg border space-y-1.5 ${cardClass}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold">{v.callsign}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-mono uppercase rounded ${
                      v.status === 'en_route'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : v.status === 'rerouting'
                          ? 'bg-amber-500/20 text-amber-300'
                          : v.status === 'delivered'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-700/50 text-slate-300'
                    }`}
                  >
                    {v.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="text-[11px] opacity-75 flex justify-between">
                  <span>Type: {v.type.replace('_', ' ')}</span>
                  <span className="font-mono">{v.speedKmh} km/h</span>
                </div>

                {v.cargo && (
                  <div className="pt-1 border-t border-slate-700/40 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1 font-medium text-cyan-300">
                        {v.cargo.coldChainRequired && <Snowflake className="w-3 h-3" />}
                        {v.cargo.category.replace('_', ' ')} ({v.cargo.units}u)
                      </span>
                      <span className="font-mono text-amber-300">{viabilityPct}% viable</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          (viabilityPct ?? 0) > 60
                            ? 'bg-emerald-400'
                            : (viabilityPct ?? 0) > 30
                              ? 'bg-amber-400'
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
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 underline focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded"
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
            <div key={s.id} className={`p-2.5 rounded-lg border space-y-1.5 ${cardClass}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">{s.name}</span>
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-mono rounded ${
                    s.online ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {s.online ? 'ONLINE' : 'STOCKOUT'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[11px] font-mono opacity-85">
                <div>Insulin: {s.inventory.insulin_plasma}</div>
                <div>Trauma: {s.inventory.trauma_kits}</div>
                <div>Water: {s.inventory.potable_water}</div>
                <div>MREs: {s.inventory.mre_rations}</div>
              </div>
            </div>
          ))}

        {activeTab === 'hazards' &&
          hazards.map((h) => (
            <div key={h.id} className={`p-2.5 rounded-lg border space-y-1 ${cardClass}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-rose-400">{h.name}</span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono uppercase rounded bg-rose-500/20 text-rose-300">
                  {h.severity}
                </span>
              </div>
              <div className="text-[11px] opacity-75">
                Type: {h.type.replace('_', ' ')} | Radius: {h.radiusMeters}m
              </div>
            </div>
          ))}
      </div>
    </aside>
  );
};
