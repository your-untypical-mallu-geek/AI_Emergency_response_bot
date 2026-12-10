import { describe, expect, it } from 'vitest';
import { generateDisruptionCascade } from '../agents/swarmBus';

describe('swarmBus A2A Multi-Agent Negotiation', () => {
  it('generates a multi-agent cascade on flash_flood', () => {
    const cascade = generateDisruptionCascade('flash_flood', 'Bayou Sector 4');
    expect(cascade.length).toBeGreaterThanOrEqual(3);
    expect(cascade[0].from).toBe('METEO-1');
    expect(cascade[0].priority).toBe('critical');
    expect(cascade.some((m) => m.from === 'ROUTE-3')).toBe(true);
    expect(cascade.some((m) => m.from === 'DISPATCH-4')).toBe(true);
  });
});
