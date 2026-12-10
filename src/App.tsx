import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  HelpCircle,
  KeyRound,
  Radio,
  Send,
  ShieldCheck,
  Sun,
  Moon,
} from 'lucide-react';
import {
  ChaosPayloadSchema,
  CommandInputSchema,
  type A2AMessage,
  type AgentId,
  type AgentState,
  type ChaosEventType,
  type CounterfactualMetrics,
  type HazardZone,
  type Shelter,
  type Supplier,
  type SupplyCategory,
  type Vehicle,
} from './types/swarm';
import {
  INITIAL_HAZARDS,
  INITIAL_MESSAGES,
  INITIAL_SHELTERS,
  INITIAL_SUPPLIERS,
  INITIAL_VEHICLES,
} from './engine/initialState';
import { computeSafeRoute } from './engine/pathfinder';
import { allocateBestDispatch } from './engine/allocator';
import { createA2AMessage, generateDisruptionCascade } from './agents/swarmBus';
import {
  generateSitRep,
  getGeminiApiKey,
  parseSwarmCommand,
  setSessionGeminiApiKey,
} from './services/geminiService';
import { TacticalMap } from './components/TacticalMap';
import { SwarmMatrix } from './components/SwarmMatrix';
import { RightDrawer } from './components/RightDrawer';
import { SwarmBrainConsole } from './components/SwarmBrainConsole';
import { FieldMeshModal } from './components/FieldMeshModal';
import { HelpModal } from './components/HelpModal';

export function App(): React.ReactElement {
  const [hazards, setHazards] = useState<HazardZone[]>(INITIAL_HAZARDS);
  const [suppliers, setSuppliers] = useState<Supplier[]>(INITIAL_SUPPLIERS);
  const [shelters, setShelters] = useState<Shelter[]>(INITIAL_SHELTERS);
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [messages, setMessages] = useState<A2AMessage[]>(INITIAL_MESSAGES);
  const [agentStates, setAgentStates] = useState<Record<AgentId, AgentState>>({
    'METEO-1': 'monitoring',
    'STOCK-2': 'monitoring',
    'ROUTE-3': 'executing',
    'DISPATCH-4': 'executing',
  });
  const [metrics, setMetrics] = useState<CounterfactualMetrics>({
    swarmAvgEtaMinutes: 7.4,
    manualAvgEtaMinutes: 19.2,
    responseTimeSavedMinutes: 11.8,
    spoilagePreventedPercent: 94.5,
    hazardExposureAvoidedCount: 4,
    deliveriesCompleted: 0,
  });

  const [commandText, setCommandText] = useState('');
  const [commandError, setCommandError] = useState<string | null>(null);
  const [priorityCategory, setPriorityCategory] = useState<SupplyCategory | undefined>(undefined);
  const [highContrast, setHighContrast] = useState(true);
  const [fieldMeshOpen, setFieldMeshOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [apiKeyOpen, setApiKeyOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeyStatus, setApiKeyStatus] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean>(() => Boolean(getGeminiApiKey()));

  // Escape key closes modals/popovers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFieldMeshOpen(false);
        setHelpOpen(false);
        setApiKeyOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Autonomous Swarm Tick: dispatch idle vehicles, move active units, decay cold-chain
  useEffect(() => {
    const timer = window.setInterval(() => {
      setVehicles((prevVehicles) => {
        let updated = prevVehicles.map((v) => {
          if (v.status !== 'en_route' && v.status !== 'rerouting') return v;
          if (v.route.length < 2) return v;

          const nextIdx = v.routeIndex + 1;
          if (nextIdx >= v.route.length) {
            // Arrived at shelter
            setMetrics((m) => ({
              ...m,
              deliveriesCompleted: m.deliveriesCompleted + 1,
              responseTimeSavedMinutes: m.responseTimeSavedMinutes + 4.2,
            }));
            return {
              ...v,
              status: 'idle' as const,
              route: [],
              routeIndex: 0,
              cargo: null,
              assignedShelterId: null,
              assignedSupplierId: null,
            };
          }

          const nextPos = v.route[nextIdx];
          const updatedCargo = v.cargo
            ? {
                ...v.cargo,
                viabilitySeconds: Math.max(
                  0,
                  v.cargo.viabilitySeconds - v.cargo.spoilageRatePerSec * 2
                ),
              }
            : null;

          return {
            ...v,
            position: nextPos,
            routeIndex: nextIdx,
            status: 'en_route' as const,
            cargo: updatedCargo,
          };
        });

        // Auto-dispatch one idle vehicle per tick if demand exists
        const decision = allocateBestDispatch(shelters, suppliers, updated, priorityCategory);
        if (decision) {
          const supplier = suppliers.find((s) => s.id === decision.supplierId);
          const shelter = shelters.find((sh) => sh.id === decision.shelterId);
          if (supplier && shelter) {
            updated = updated.map((v) => {
              if (v.id !== decision.vehicleId) return v;
              const routeRes = computeSafeRoute(
                v.position,
                shelter.location,
                hazards,
                v.type === 'drone'
              );
              return {
                ...v,
                status: 'en_route',
                assignedSupplierId: supplier.id,
                assignedShelterId: shelter.id,
                cargo: decision.cargo,
                route: routeRes.route,
                routeIndex: 0,
                hazardExposureAvoided: v.hazardExposureAvoided + routeRes.hazardAvoidedCount,
              };
            });
          }
        }

        return updated;
      });
    }, 1500);

    return () => window.clearInterval(timer);
  }, [hazards, priorityCategory, shelters, suppliers]);

  const handleInjectChaos = useCallback(
    (type: ChaosEventType) => {
      const parsed = ChaosPayloadSchema.safeParse({ type });
      if (!parsed.success) return;

      let detail = '';
      if (type === 'flash_flood') {
        const newHazard: HazardZone = {
          id: `haz-${Date.now()}`,
          name: 'Sector 4 Flash Flood Surge',
          type: 'flash_flood',
          severity: 'critical',
          center: [29.756, -95.342],
          radiusMeters: 900,
          polygon: [
            [29.764, -95.35],
            [29.764, -95.334],
            [29.748, -95.334],
            [29.748, -95.35],
          ],
          active: true,
          createdAt: Date.now(),
        };
        setHazards((prev) => [newHazard, ...prev]);
        detail = newHazard.name;
      } else if (type === 'bridge_collapse') {
        const bridgeHazard: HazardZone = {
          id: `haz-${Date.now()}`,
          name: 'East River Bridge Collapse',
          type: 'bridge_collapse',
          severity: 'critical',
          center: [29.768, -95.358],
          radiusMeters: 650,
          polygon: [
            [29.773, -95.364],
            [29.773, -95.352],
            [29.763, -95.352],
            [29.763, -95.364],
          ],
          active: true,
          createdAt: Date.now(),
        };
        setHazards((prev) => [bridgeHazard, ...prev]);
        detail = bridgeHazard.name;
      } else if (type === 'supplier_stockout') {
        setSuppliers((prev) =>
          prev.map((s, idx) => (idx === 0 ? { ...s, online: false } : s))
        );
        detail = 'Northgate Med & Cold-Chain Hub';
      } else if (type === 'medical_surge') {
        setShelters((prev) =>
          prev.map((sh, idx) =>
            idx === 0 ? { ...sh, urgency: 99, demands: { ...sh.demands, insulin_plasma: 90 } } : sh
          )
        );
        detail = 'Sector 4 Civic Medical Shelter (Urgency 99)';
      }

      // Reroute active ground vehicles immediately
      setVehicles((prev) =>
        prev.map((v) => {
          if (v.status !== 'en_route' || !v.assignedShelterId) return v;
          const target = shelters.find((sh) => sh.id === v.assignedShelterId);
          if (!target) return v;
          const reroute = computeSafeRoute(v.position, target.location, hazards, v.type === 'drone');
          return {
            ...v,
            status: 'rerouting',
            route: reroute.route,
            routeIndex: 0,
            hazardExposureAvoided: v.hazardExposureAvoided + 1,
          };
        })
      );

      setMetrics((m) => ({
        ...m,
        hazardExposureAvoidedCount: m.hazardExposureAvoidedCount + 1,
      }));

      setAgentStates({
        'METEO-1': 'alert',
        'STOCK-2': 'negotiating',
        'ROUTE-3': 'executing',
        'DISPATCH-4': 'negotiating',
      });

      const cascade = generateDisruptionCascade(type, detail);
      setMessages((prev) => [...cascade, ...prev]);
    },
    [hazards, shelters]
  );

  const handleCommandSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommandError(null);

    const validated = CommandInputSchema.safeParse({ text: commandText });
    if (!validated.success) {
      setCommandError(validated.error.issues[0]?.message ?? 'Invalid command.');
      return;
    }

    const { directive, source } = await parseSwarmCommand(validated.data.text);
    if (directive.priorityCategory) {
      setPriorityCategory(directive.priorityCategory);
    }

    const msg = createA2AMessage(
      'DISPATCH-4',
      'ALL',
      'DISPATCH_ORDER',
      `[${source.toUpperCase()}] ${directive.actionSummary}`,
      'high'
    );
    setMessages((prev) => [msg, ...prev]);
    setCommandText('');
  };

  const handleExportSitRep = async () => {
    const { markdown, source } = await generateSitRep({
      vehicles,
      shelters,
      hazards,
      metrics,
    });
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AEGIS-SWARM-SITREP-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);

    setMessages((prev) => [
      createA2AMessage(
        'DISPATCH-4',
        'ALL',
        'DISPATCH_ORDER',
        `Executive SitRep exported (${source.toUpperCase()}).`,
        'normal'
      ),
      ...prev,
    ]);
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    const res = setSessionGeminiApiKey(apiKeyInput);
    if (!res.ok) {
      setApiKeyStatus(res.error ?? 'Invalid key');
      return;
    }
    setHasApiKey(Boolean(getGeminiApiKey()));
    setApiKeyStatus('Saved to sessionStorage.');
    setApiKeyInput('');
    setApiKeyOpen(false);
  };

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform);
  const shortcutLabel = isMac ? '⌘K' : 'Ctrl+K';

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden ${
        highContrast ? 'aegis-high-contrast bg-slate-100 text-slate-900' : 'bg-[#070B14] text-slate-100'
      }`}
    >
      {/* Full-bleed Map Canvas (70%+ open map) */}
      <main className="absolute inset-0">
        <TacticalMap
          hazards={hazards}
          suppliers={suppliers}
          shelters={shelters}
          vehicles={vehicles}
        />
      </main>

      {/* Floating macOS Top Menu Bar */}
      <header className="absolute top-3 left-3 right-3 z-[1000] flex justify-center pointer-events-none">
        <div
          className={`pointer-events-auto relative flex items-center justify-between gap-2.5 px-4 py-2 w-full max-w-6xl transition-all duration-200 ${
            highContrast ? 'macos-glass text-slate-900' : 'macos-glass-dark text-slate-100'
          }`}
        >
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-cyan-500" />
            </div>
            <div className="hidden sm:block">
              <h1 className="font-display text-xs font-bold tracking-wider uppercase">
                AEGIS-SWARM
              </h1>
              <span className="text-[10px] font-mono text-emerald-500">
                Saved +{metrics.responseTimeSavedMinutes.toFixed(1)}m
              </span>
            </div>
          </div>

          {/* ⌘K-style Natural-Language Command Bar */}
          <form onSubmit={handleCommandSubmit} className="flex-1 max-w-md flex items-center gap-1.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={commandText}
                onChange={(e) => setCommandText(e.target.value)}
                placeholder={`${shortcutLabel} Command swarm (e.g. "Prioritize insulin")`}
                aria-label="Natural-language swarm command"
                className={`w-full px-3.5 py-1.5 text-xs rounded-full border focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                  highContrast
                    ? 'bg-white/80 border-slate-300 text-slate-900 placeholder-slate-500'
                    : 'bg-slate-950/60 border-white/15 text-slate-100 placeholder-slate-400'
                }`}
              />
              {commandError && (
                <span role="alert" className="absolute left-3 -bottom-4 text-[10px] text-rose-500">
                  {commandError}
                </span>
              )}
            </div>
            <button
              type="submit"
              aria-label="Execute swarm command"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-300"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Tactical Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="Open Help Guide"
              title="New here? Click Help"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Help</span>
            </button>

            <button
              type="button"
              onClick={() => setFieldMeshOpen(true)}
              aria-label="Toggle Offline Radio Mode"
              title="Simulates texting orders when cell towers are down"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              <Radio className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Offline Radio Mode</span>
            </button>

            <button
              type="button"
              onClick={handleExportSitRep}
              aria-label="Save Report"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Save Report</span>
            </button>

            <button
              type="button"
              onClick={() => setHighContrast((prev) => !prev)}
              aria-label="Toggle High-Contrast Daylight Mode"
              className="p-1.5 rounded-full hover:bg-slate-500/20 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              {highContrast ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setApiKeyOpen((prev) => !prev)}
                aria-label="Configure optional Gemini API key"
                className={`p-1.5 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                  hasApiKey ? 'text-emerald-500 bg-emerald-500/15' : 'hover:bg-slate-500/20'
                }`}
              >
                <KeyRound className="w-4 h-4" />
              </button>

              {apiKeyOpen && (
                <form
                  onSubmit={handleSaveApiKey}
                  className="absolute right-0 mt-2 w-72 p-3.5 rounded-2xl bg-slate-900/95 text-slate-100 border border-white/15 shadow-2xl z-[1500] space-y-2 backdrop-blur-xl"
                >
                  <div className="text-xs font-semibold">
                    Optional Gemini API Key (sessionStorage)
                  </div>
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="Paste AIza... key (or leave blank)"
                    aria-label="Gemini API Key"
                    className="w-full px-3 py-1.5 text-xs rounded-full bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                  {apiKeyStatus && <div className="text-[11px] text-cyan-400">{apiKeyStatus}</div>}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setApiKeyOpen(false)}
                      className="px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 text-xs font-semibold rounded-full bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                    >
                      Save
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Left HUD: Collapsible Agent Swarm Matrix */}
      <div className="absolute top-20 left-3 max-h-[calc(100vh-170px)] z-[500] pointer-events-none flex">
        <div className="pointer-events-auto">
          <SwarmMatrix
            agentStates={agentStates}
            metrics={metrics}
            highContrast={highContrast}
          />
        </div>
      </div>

      {/* Right HUD: Collapsible Tabbed Fleet / Depots / Hazards */}
      <div className="absolute top-20 right-3 max-h-[calc(100vh-170px)] z-[500] pointer-events-none flex">
        <div className="pointer-events-auto">
          <RightDrawer
            vehicles={vehicles}
            suppliers={suppliers}
            hazards={hazards}
            highContrast={highContrast}
          />
        </div>
      </div>

      {/* Bottom Center: Floating macOS Dock (Chaos Injector + Swarm Brain Ticker) */}
      <div className="absolute left-0 right-0 bottom-3 z-[600] flex justify-center pointer-events-none">
        <div className="pointer-events-auto">
          <SwarmBrainConsole
            messages={messages}
            onInjectChaos={handleInjectChaos}
            highContrast={highContrast}
          />
        </div>
      </div>

      <FieldMeshModal
        open={fieldMeshOpen}
        onClose={() => setFieldMeshOpen(false)}
        vehicles={vehicles}
      />

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}

export default App;
