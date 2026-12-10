import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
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
  const [highContrast, setHighContrast] = useState(false);
  const [fieldMeshOpen, setFieldMeshOpen] = useState(false);
  const [apiKeyOpen, setApiKeyOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeyStatus, setApiKeyStatus] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean>(() => Boolean(getGeminiApiKey()));

  // Escape key closes modals/popovers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFieldMeshOpen(false);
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

  return (
    <div
      className={`h-screen w-screen overflow-hidden flex flex-col ${
        highContrast ? 'aegis-high-contrast bg-slate-100 text-slate-950' : 'bg-[#070B14] text-slate-100'
      }`}
    >
      {/* Top Command Bar */}
      <header className="z-[1000] flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md text-slate-100">
        <div className="flex items-center gap-2.5 shrink-0">
          <ShieldCheck className="w-6 h-6 text-cyan-400" />
          <div>
            <h1 className="font-display text-sm font-bold tracking-wider uppercase">
              AEGIS-SWARM
            </h1>
            <p className="text-[10px] font-mono text-cyan-400">
              AUTONOMOUS LOGISTICS &amp; RELIEF SWARM
            </p>
          </div>
        </div>

        {/* Natural-Language Command Bar */}
        <form onSubmit={handleCommandSubmit} className="flex-1 max-w-xl flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={commandText}
              onChange={(e) => setCommandText(e.target.value)}
              placeholder='Command swarm (e.g., "Prioritize insulin to Sector 4")'
              aria-label="Natural-language swarm command"
              className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400"
            />
            {commandError && (
              <span role="alert" className="absolute left-0 -bottom-4 text-[10px] text-rose-400">
                {commandError}
              </span>
            )}
          </div>
          <button
            type="submit"
            aria-label="Execute swarm command"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition focus:outline-none focus:ring-2 focus:ring-cyan-300"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Dispatch</span>
          </button>
        </form>

        {/* Tactical Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setFieldMeshOpen(true)}
            aria-label="Toggle Field Mesh Mode"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <Radio className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Field Mesh</span>
          </button>

          <button
            type="button"
            onClick={handleExportSitRep}
            aria-label="Export Executive SitRep"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">SitRep</span>
          </button>

          <button
            type="button"
            onClick={() => setHighContrast((prev) => !prev)}
            aria-label="Toggle High-Contrast Daylight Mode"
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            {highContrast ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setApiKeyOpen((prev) => !prev)}
              aria-label="Configure optional Gemini API key"
              className={`p-1.5 rounded-lg border focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                hasApiKey
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              <KeyRound className="w-4 h-4" />
            </button>

            {apiKeyOpen && (
              <form
                onSubmit={handleSaveApiKey}
                className="absolute right-0 mt-2 w-72 p-3 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl z-[1500] space-y-2"
              >
                <div className="text-xs font-semibold text-slate-200">
                  Optional Gemini API Key (sessionStorage)
                </div>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste AIza... key (or leave blank)"
                  aria-label="Gemini API Key"
                  className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
                {apiKeyStatus && <div className="text-[11px] text-cyan-400">{apiKeyStatus}</div>}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setApiKeyOpen(false)}
                    className="px-2 py-1 text-xs text-slate-400 hover:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-2.5 py-1 text-xs font-semibold rounded bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                  >
                    Save
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </header>

      {/* Main Tactical Viewport */}
      <main className="relative flex-1 overflow-hidden">
        <TacticalMap
          hazards={hazards}
          suppliers={suppliers}
          shelters={shelters}
          vehicles={vehicles}
          highContrast={highContrast}
        />

        {/* Left HUD: Agent Swarm Matrix + Chaos Injector */}
        <div className="absolute top-3 left-3 bottom-52 max-h-[calc(100vh-14.5rem)] z-[500] pointer-events-auto flex">
          <SwarmMatrix
            agentStates={agentStates}
            metrics={metrics}
            onInjectChaos={handleInjectChaos}
            highContrast={highContrast}
          />
        </div>

        {/* Right HUD: Tabbed Fleet / Suppliers / Hazards */}
        <div className="absolute top-3 right-3 bottom-52 max-h-[calc(100vh-14.5rem)] z-[500] pointer-events-auto flex">
          <RightDrawer
            vehicles={vehicles}
            suppliers={suppliers}
            hazards={hazards}
            highContrast={highContrast}
          />
        </div>

        {/* Bottom HUD: Collapsible Swarm Brain A2A Console */}
        <div className="absolute left-3 right-3 bottom-3 z-[500] pointer-events-auto">
          <SwarmBrainConsole messages={messages} highContrast={highContrast} />
        </div>
      </main>

      <FieldMeshModal
        open={fieldMeshOpen}
        onClose={() => setFieldMeshOpen(false)}
        vehicles={vehicles}
      />
    </div>
  );
}

export default App;
