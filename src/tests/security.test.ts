import { describe, expect, it } from 'vitest';
import { ApiKeySchema, ChaosPayloadSchema, CommandInputSchema } from '../types/swarm';

describe('Security & Zod Input Validation', () => {
  it('rejects empty or XSS-like command inputs', () => {
    expect(CommandInputSchema.safeParse({ text: 'hi' }).success).toBe(false);
    expect(CommandInputSchema.safeParse({ text: '<script>alert(1)</script>' }).success).toBe(false);
    expect(
      CommandInputSchema.safeParse({ text: 'Prioritize insulin to Sector 4' }).success
    ).toBe(true);
  });

  it('rejects invalid chaos event types', () => {
    expect(ChaosPayloadSchema.safeParse({ type: 'meteor_strike' }).success).toBe(false);
    expect(ChaosPayloadSchema.safeParse({ type: 'flash_flood' }).success).toBe(true);
  });

  it('validates Gemini API key format safely', () => {
    expect(ApiKeySchema.safeParse('short').success).toBe(false);
    expect(ApiKeySchema.safeParse('AIzaSyDummyValidKeyFormat1234567890').success).toBe(true);
  });
});
