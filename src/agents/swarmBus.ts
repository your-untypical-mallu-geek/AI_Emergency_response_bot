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
          `Flood spotted (${detail}) -> Marking danger zone on the map.`,
          'critical'
        ),
        createA2AMessage(
          'ROUTE-3',
          'DISPATCH-4',
          'ROUTE_COMPUTED',
          'Rerouting active trucks onto safe dry roads (+6 mins).',
          'high'
        ),
        createA2AMessage(
          'DISPATCH-4',
          'STOCK-2',
          'NEGOTIATION',
          'Sending medical drones over the flood for cold-chain insulin.',
          'high'
        ),
      ];
    case 'bridge_collapse':
      return [
        createA2AMessage(
          'ROUTE-3',
          'ALL',
          'WEATHER_ALERT',
          `Bridge out (${detail}) -> Road closed to all trucks.`,
          'critical'
        ),
        createA2AMessage(
          'DISPATCH-4',
          'ROUTE-3',
          'NEGOTIATION',
          'Switching to alternate river crossing & drone airlift.',
          'high'
        ),
        createA2AMessage(
          'ROUTE-3',
          'DISPATCH-4',
          'ROUTE_COMPUTED',
          'Safe detour locked. Zero danger exposure.',
          'normal'
        ),
      ];
    case 'supplier_stockout':
      return [
        createA2AMessage(
          'STOCK-2',
          'DISPATCH-4',
          'INVENTORY_LOCK',
          `Warehouse empty (${detail}) -> Checking backup depots.`,
          'critical'
        ),
        createA2AMessage(
          'STOCK-2',
          'ROUTE-3',
          'NEGOTIATION',
          'Reserved supplies at backup depot; updating driver pickup.',
          'high'
        ),
      ];
    case 'medical_surge':
      return [
        createA2AMessage(
          'DISPATCH-4',
          'STOCK-2',
          'NEGOTIATION',
          `Medical surge (${detail}) -> Prioritizing insulin & trauma kits.`,
          'critical'
        ),
        createA2AMessage(
          'STOCK-2',
          'DISPATCH-4',
          'INVENTORY_LOCK',
          'Cold-chain medicine packed. Dispatching fastest drone now.',
          'high'
        ),
      ];
  }
}
