import type {
  CargoManifest,
  Shelter,
  Supplier,
  SupplyCategory,
  Vehicle,
} from '../types/swarm';
import { haversineKm } from './geo';

export interface AllocationDecision {
  vehicleId: string;
  supplierId: string;
  shelterId: string;
  cargo: CargoManifest;
  score: number;
}

const SUPPLY_PRIORITY_WEIGHT: Record<SupplyCategory, number> = {
  insulin_plasma: 4.0,
  trauma_kits: 2.5,
  potable_water: 1.8,
  mre_rations: 1.0,
};

const COLD_CHAIN_META: Record<
  SupplyCategory,
  { maxViabilitySeconds: number; spoilageRatePerSec: number; coldChainRequired: boolean }
> = {
  insulin_plasma: { maxViabilitySeconds: 1800, spoilageRatePerSec: 1.5, coldChainRequired: true },
  trauma_kits: { maxViabilitySeconds: 3600, spoilageRatePerSec: 0.4, coldChainRequired: false },
  potable_water: { maxViabilitySeconds: 7200, spoilageRatePerSec: 0.1, coldChainRequired: false },
  mre_rations: { maxViabilitySeconds: 14400, spoilageRatePerSec: 0.05, coldChainRequired: false },
};

/**
 * Matches the highest-urgency shelter demand with the best online regional supplier
 * and fastest available vehicle (prioritizing drones/ambulances for cold-chain cargo).
 */
export function allocateBestDispatch(
  shelters: Shelter[],
  suppliers: Supplier[],
  vehicles: Vehicle[],
  priorityOverride?: SupplyCategory
): AllocationDecision | null {
  const idleVehicles = vehicles.filter((v) => v.status === 'idle');
  const onlineSuppliers = suppliers.filter((s) => s.online);
  if (idleVehicles.length === 0 || onlineSuppliers.length === 0) return null;

  let best: AllocationDecision | null = null;

  const sortedShelters = [...shelters].sort((a, b) => b.urgency - a.urgency);

  for (const shelter of sortedShelters) {
    const categories = (Object.keys(shelter.demands) as SupplyCategory[]).filter(
      (cat) => shelter.demands[cat] - shelter.fulfilled[cat] > 0
    );

    for (const category of categories) {
      const needed = shelter.demands[category] - shelter.fulfilled[category];
      const priorityBoost = priorityOverride === category ? 2.5 : 1.0;

      for (const supplier of onlineSuppliers) {
        const available = supplier.inventory[category];
        if (available <= 0) continue;

        for (const vehicle of idleVehicles) {
          const units = Math.min(needed, available, vehicle.capacityUnits);
          if (units <= 0) continue;

          const distKm =
            haversineKm(vehicle.position, supplier.location) +
            haversineKm(supplier.location, shelter.location);

          // Cold-chain cargo strongly prefers fast aerial drones or ambulances
          const speedBonus =
            COLD_CHAIN_META[category].coldChainRequired &&
            (vehicle.type === 'drone' || vehicle.type === 'ambulance')
              ? 1.8
              : 1.0;

          const score =
            (shelter.urgency * SUPPLY_PRIORITY_WEIGHT[category] * priorityBoost * speedBonus) /
            Math.max(0.5, distKm);

          if (!best || score > best.score) {
            const meta = COLD_CHAIN_META[category];
            best = {
              vehicleId: vehicle.id,
              supplierId: supplier.id,
              shelterId: shelter.id,
              cargo: {
                category,
                units,
                viabilitySeconds: meta.maxViabilitySeconds,
                maxViabilitySeconds: meta.maxViabilitySeconds,
                spoilageRatePerSec: meta.spoilageRatePerSec,
                coldChainRequired: meta.coldChainRequired,
              },
              score,
            };
          }
        }
      }
    }
  }

  return best;
}
