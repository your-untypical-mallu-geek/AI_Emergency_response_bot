import { describe, expect, it } from 'vitest';
import { allocateBestDispatch } from '../engine/allocator';
import { INITIAL_SHELTERS, INITIAL_SUPPLIERS, INITIAL_VEHICLES } from '../engine/initialState';

describe('allocateBestDispatch (Cold-Chain & Supplier Allocator)', () => {
  it('prioritizes cold-chain insulin_plasma and fast units for high-urgency shelters', () => {
    const decision = allocateBestDispatch(INITIAL_SHELTERS, INITIAL_SUPPLIERS, INITIAL_VEHICLES);
    expect(decision).not.toBeNull();
    expect(decision?.cargo.category).toBe('insulin_plasma');
    expect(decision?.cargo.coldChainRequired).toBe(true);
    expect(['sh-sec3', 'sh-sec4']).toContain(decision?.shelterId);
  });

  it('skips offline suppliers during stockout', () => {
    const suppliersWithStockout = INITIAL_SUPPLIERS.map((s) =>
      s.id === 'sup-north' ? { ...s, online: false } : s
    );
    const decision = allocateBestDispatch(INITIAL_SHELTERS, suppliersWithStockout, INITIAL_VEHICLES);
    expect(decision).not.toBeNull();
    expect(decision?.supplierId).not.toBe('sup-north');
  });
});
