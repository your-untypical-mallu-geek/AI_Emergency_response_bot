import {
  ApiKeySchema,
  SwarmDirectiveSchema,
  type CounterfactualMetrics,
  type HazardZone,
  type Shelter,
  type SwarmDirective,
  type Vehicle,
} from '../types/swarm';

const SESSION_KEY = 'aegis_gemini_api_key';

/**
 * Retrieves the optional Gemini API key from sessionStorage or Vite env.
 */
export function getGeminiApiKey(): string | null {
  try {
    const sessionVal = window.sessionStorage.getItem(SESSION_KEY);
    if (sessionVal && sessionVal.trim().length > 0) {
      return sessionVal.trim();
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  const envVal = import.meta.env.VITE_GEMINI_API_KEY;
  if (typeof envVal === 'string' && envVal.trim().length > 0) {
    return envVal.trim();
  }
  return null;
}

/**
 * Validates and stores an optional Gemini API key in sessionStorage only.
 */
export function setSessionGeminiApiKey(key: string): { ok: boolean; error?: string } {
  if (!key.trim()) {
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
    return { ok: true };
  }
  const parsed = ApiKeySchema.safeParse(key);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid API key format.' };
  }
  try {
    window.sessionStorage.setItem(SESSION_KEY, parsed.data);
  } catch {
    return { ok: false, error: 'Unable to access sessionStorage.' };
  }
  return { ok: true };
}

/**
 * Deterministic fallback parser when no Gemini API key is configured.
 */
export function parseCommandDeterministic(commandText: string): SwarmDirective {
  const lower = commandText.toLowerCase();
  let priorityCategory: SwarmDirective['priorityCategory'];

  if (lower.includes('insulin') || lower.includes('plasma') || lower.includes('cold')) {
    priorityCategory = 'insulin_plasma';
  } else if (lower.includes('water') || lower.includes('hydrat')) {
    priorityCategory = 'potable_water';
  } else if (lower.includes('trauma') || lower.includes('medic') || lower.includes('kit')) {
    priorityCategory = 'trauma_kits';
  } else if (lower.includes('mre') || lower.includes('food') || lower.includes('ration')) {
    priorityCategory = 'mre_rations';
  }

  const sectorMatch = commandText.match(/sector\s*(\d+)/i);
  const targetSector = sectorMatch ? `Sector ${sectorMatch[1]}` : undefined;

  return {
    priorityCategory,
    targetSector,
    avoidHazards: true,
    actionSummary: `Deterministic Swarm Directive: ${
      priorityCategory ? `Prioritize ${priorityCategory.replace('_', ' ')}` : 'Optimize fleet'
    }${targetSector ? ` for ${targetSector}` : ''} with hazard avoidance.`,
    urgencyBoost: 20,
  };
}

/**
 * Parses a natural-language command into a Zod-validated SwarmDirective using
 * Google Gemini (gemini-2.5-flash) with automatic fallback to the deterministic engine.
 */
export async function parseSwarmCommand(
  commandText: string
): Promise<{ directive: SwarmDirective; source: 'gemini' | 'deterministic' }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return { directive: parseCommandDeterministic(commandText), source: 'deterministic' };
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const prompt = `You are AEGIS-SWARM's tactical command parser. Convert the operator's command into JSON matching this schema:
{
  "priorityCategory": "insulin_plasma" | "potable_water" | "mre_rations" | "trauma_kits" (optional),
  "targetSector": "Sector N" (optional),
  "avoidHazards": boolean,
  "actionSummary": string (concise 1-sentence tactical summary),
  "urgencyBoost": number (0-50)
}
Operator command: "${commandText}"
Return ONLY valid JSON.`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
      }),
    });

    if (!response.ok) {
      return { directive: parseCommandDeterministic(commandText), source: 'deterministic' };
    }

    const data: unknown = await response.json();
    const rawText =
      (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> })
        ?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    const parsedJson: unknown = JSON.parse(rawText);
    const validated = SwarmDirectiveSchema.safeParse(parsedJson);
    if (!validated.success) {
      return { directive: parseCommandDeterministic(commandText), source: 'deterministic' };
    }

    return { directive: validated.data, source: 'gemini' };
  } catch {
    return { directive: parseCommandDeterministic(commandText), source: 'deterministic' };
  }
}

/**
 * Generates an Executive Situation Report (SitRep) in Markdown.
 * Uses Gemini 2.5 Flash when an API key is present, otherwise builds a deterministic report.
 */
export async function generateSitRep(params: {
  vehicles: Vehicle[];
  shelters: Shelter[];
  hazards: HazardZone[];
  metrics: CounterfactualMetrics;
}): Promise<{ markdown: string; source: 'gemini' | 'deterministic' }> {
  const { vehicles, shelters, hazards, metrics } = params;
  const activeHazards = hazards.filter((h) => h.active);
  const enRoute = vehicles.filter((v) => v.status === 'en_route' || v.status === 'rerouting');

  const deterministicReport = `# AEGIS-SWARM EXECUTIVE SITUATION REPORT (SITREP)
**Timestamp:** ${new Date().toISOString()}
**Operational Status:** AUTONOMOUS SWARM ACTIVE

## 1. Fleet & Logistics Summary
- **Active Dispatches:** ${enRoute.length} / ${vehicles.length} units deployed
- **Deliveries Completed:** ${metrics.deliveriesCompleted}
- **Active Hazard Zones:** ${activeHazards.length} (${activeHazards.map((h) => h.name).join(', ') || 'None'})

## 2. Counterfactual ROI (AI Swarm vs. Manual Dispatch)
- **Response Time Saved:** ${metrics.responseTimeSavedMinutes.toFixed(1)} min
- **Cold-Chain Spoilage Prevented:** ${metrics.spoilagePreventedPercent.toFixed(1)}%
- **Hazard Exposures Avoided:** ${metrics.hazardExposureAvoidedCount}

## 3. Shelter Urgency Snapshot
${shelters
  .map(
    (s) =>
      `- **${s.name}** (${s.sector}): Urgency ${s.urgency}/100 | Pop: ${s.population} | Insulin Fulfilled: ${s.fulfilled.insulin_plasma}/${s.demands.insulin_plasma}`
  )
  .join('\n')}
`;

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return { markdown: deterministicReport, source: 'deterministic' };
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Enhance this emergency logistics SitRep into a crisp, executive 3-section Markdown briefing:\n\n${deterministicReport}`,
              },
            ],
          },
        ],
        generationConfig: { temperature: 0.3 },
      }),
    });

    if (!response.ok) {
      return { markdown: deterministicReport, source: 'deterministic' };
    }

    const data: unknown = await response.json();
    const text =
      (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> })
        ?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    if (!text.trim()) {
      return { markdown: deterministicReport, source: 'deterministic' };
    }
    return { markdown: text, source: 'gemini' };
  } catch {
    return { markdown: deterministicReport, source: 'deterministic' };
  }
}
