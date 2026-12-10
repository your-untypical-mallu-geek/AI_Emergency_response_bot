import type { A2AMessage, AgentId, ChaosEventType } from '../types/swarm';

let msgCounter = 1;

/**
 * Creates a structured A2A message for the Swarm Brain console.
 */
export function createA2AMessage(
  from: AgentId,
  to: AgentId | 'ALL',
  topic: A2AMessage['topic'],
  content: string,
  priority: A2AMessage['priority'] = 'normal'
): A2AMessage {
  return {
    id: `msg-${Date.now()}-${msgCounter++}`,
    timestamp: Date.now(),
    from,
    to,
    topic,
    content,
    priority,
  };
}

/**
 * Generates the deterministic A2A multi-agent negotiation cascade when a disruption occurs.
 */
export function generateDisruptionCascade(eventType: ChaosEventType, detail: string): A2AMessage[] {
  switch (eventType) {
    case 'flash_flood':
      return [
        createA2AMessage(
          'METEO-1',
          'ALL',
          'WEATHER_ALERT',
          `FLASH FLOOD DETECTED: ${detail}. Expanding exclusion polygon.`,
          'critical'
        ),
        createA2AMessage(
          'ROUTE-3',
          'DISPATCH-4',
          'ROUTE_COMPUTED',
          'Recalculating A* safe corridors around flood polygon for all active ground units.',
          'high'
        ),
        createA2AMessage(
          'DISPATCH-4',
          'STOCK-2',
          'NEGOTIATION',
          'Rerouting ground fleet; requesting aerial drone priority for cold-chain insulin.',
          'high'
        ),
      ];
    case 'bridge_collapse':
      return [
        createA2AMessage(
          'ROUTE-3',
          'ALL',
          'WEATHER_ALERT',
          `INFRASTRUCTURE FAILURE: ${detail}. Corridor severed.`,
          'critical'
        ),
        createA2AMessage(
          'DISPATCH-4',
          'ROUTE-3',
          'NEGOTIATION',
          'Confirming alternate river crossing or amphibious/drone handoff.',
          'high'
        ),
        createA2AMessage(
          'ROUTE-3',
          'DISPATCH-4',
          'ROUTE_COMPUTED',
          'Safe detour locked. Zero hazard exposure.',
          'normal'
        ),
      ];
    case 'supplier_stockout':
      return [
        createA2AMessage(
          'STOCK-2',
          'DISPATCH-4',
          'INVENTORY_LOCK',
          `SUPPLIER OFFLINE/STOCKOUT: ${detail}. Re-indexing regional depots.`,
          'critical'
        ),
        createA2AMessage(
          'STOCK-2',
          'ROUTE-3',
          'NEGOTIATION',
          'Locking secondary depot inventory; requesting updated pickup waypoints.',
          'high'
        ),
      ];
    case 'medical_surge':
      return [
        createA2AMessage(
          'DISPATCH-4',
          'STOCK-2',
          'NEGOTIATION',
          `MEDICAL SURGE: ${detail}. Escalating insulin_plasma & trauma_kits priority.`,
          'critical'
        ),
        createA2AMessage(
          'STOCK-2',
          'DISPATCH-4',
          'INVENTORY_LOCK',
          'Cold-chain stock reserved. Assigning fastest available unit.',
          'high'
        ),
      ];
  }
}
