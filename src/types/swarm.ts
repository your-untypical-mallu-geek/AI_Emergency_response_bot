import { z } from 'zod';

/** Geographic coordinate [latitude, longitude]. */
export type LatLng = [number, number];

export type SupplyCategory = 'insulin_plasma' | 'potable_water' | 'mre_rations' | 'trauma_kits';

export type VehicleType = 'drone' | 'ambulance' | 'cargo_truck' | 'amphibious';

export type VehicleStatus = 'idle' | 'en_route' | 'rerouting' | 'delivered' | 'stranded';

export type AgentId = 'METEO-1' | 'STOCK-2' | 'ROUTE-3' | 'DISPATCH-4';

export type AgentState = 'monitoring' | 'negotiating' | 'executing' | 'alert';

export type HazardType = 'flash_flood' | 'bridge_collapse' | 'storm_cell' | 'road_blockade';

export type ChaosEventType =
  | 'flash_flood'
  | 'bridge_collapse'
  | 'supplier_stockout'
  | 'medical_surge';

export interface HazardZone {
  id: string;
  name: string;
  type: HazardType;
  severity: 'critical' | 'high' | 'moderate';
  center: LatLng;
  radiusMeters: number;
  polygon: LatLng[];
  active: boolean;
  createdAt: number;
}

export interface Supplier {
  id: string;
  name: string;
  location: LatLng;
  sector: string;
  online: boolean;
  inventory: Record<SupplyCategory, number>;
}

export interface Shelter {
  id: string;
  name: string;
  sector: string;
  location: LatLng;
  population: number;
  urgency: number; // 1-100
  demands: Record<SupplyCategory, number>;
  fulfilled: Record<SupplyCategory, number>;
}

export interface CargoManifest {
  category: SupplyCategory;
  units: number;
  viabilitySeconds: number;
  maxViabilitySeconds: number;
  spoilageRatePerSec: number;
  coldChainRequired: boolean;
}

export interface Vehicle {
  id: string;
  callsign: string;
  type: VehicleType;
  status: VehicleStatus;
  position: LatLng;
  speedKmh: number;
  capacityUnits: number;
  assignedShelterId: string | null;
  assignedSupplierId: string | null;
  cargo: CargoManifest | null;
  route: LatLng[];
  routeIndex: number;
  etaSeconds: number;
  hazardExposureAvoided: number;
}

export interface A2AMessage {
  id: string;
  timestamp: number;
  from: AgentId;
  to: AgentId | 'ALL';
  topic: 'WEATHER_ALERT' | 'INVENTORY_LOCK' | 'ROUTE_COMPUTED' | 'DISPATCH_ORDER' | 'NEGOTIATION';
  content: string;
  priority: 'normal' | 'high' | 'critical';
}

export interface CounterfactualMetrics {
  swarmAvgEtaMinutes: number;
  manualAvgEtaMinutes: number;
  responseTimeSavedMinutes: number;
  spoilagePreventedPercent: number;
  hazardExposureAvoidedCount: number;
  deliveriesCompleted: number;
}

export interface WeatherTelemetry {
  condition: 'SEVERE_STORM' | 'FLASH_FLOOD_WARNING' | 'HIGH_WINDS' | 'CLEARING';
  windKmh: number;
  rainfallMmHr: number;
  visibilityKm: number;
  updatedAt: number;
}

/** Zod schema for validating natural-language command bar input. */
export const CommandInputSchema = z.object({
  text: z
    .string()
    .trim()
    .min(3, 'Command must be at least 3 characters.')
    .max(280, 'Command must be 280 characters or fewer.')
    .refine((val) => !/[<>]/.test(val), 'Invalid characters detected in command.'),
});

/** Zod schema for validating Chaos Monkey disaster injection payloads. */
export const ChaosPayloadSchema = z.object({
  type: z.enum(['flash_flood', 'bridge_collapse', 'supplier_stockout', 'medical_surge']),
  targetId: z.string().min(1).max(64).optional(),
});

/** Zod schema for validating Gemini API structured directive output. */
export const SwarmDirectiveSchema = z.object({
  priorityCategory: z.enum(['insulin_plasma', 'potable_water', 'mre_rations', 'trauma_kits']).optional(),
  targetSector: z.string().max(40).optional(),
  avoidHazards: z.boolean().default(true),
  actionSummary: z.string().min(3).max(240),
  urgencyBoost: z.number().min(0).max(50).default(15),
});

export type SwarmDirective = z.infer<typeof SwarmDirectiveSchema>;

/** Zod schema for validating Gemini API key format (basic sanity check). */
export const ApiKeySchema = z
  .string()
  .trim()
  .min(20, 'API key appears too short.')
  .max(120, 'API key appears too long.')
  .regex(/^[A-Za-z0-9_-]+$/, 'API key contains invalid characters.');
