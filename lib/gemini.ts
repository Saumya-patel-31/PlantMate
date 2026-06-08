import type { AIHealthResult } from '@/types';

const MODEL = 'gemini-3.5-flash';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export const HEALTH_CHECK_PROMPT = `You are an expert botanist and plant doctor. Analyze this photo of a houseplant and provide:
1. Overall health score (1-10, where 10 is perfect health)
2. List of any issues detected (e.g. overwatering, underwatering, pest damage, nutrient deficiency, root rot, sunburn)
3. Detailed diagnosis (2-3 sentences)
4. Specific actionable recommendations (what to do in the next 24-48 hours and the next week)
5. Preventive tips going forward`;

// Structured-output schema so Gemini returns exactly the JSON we expect.
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    health_score: { type: 'integer' },
    issues: { type: 'array', items: { type: 'string' } },
    diagnosis: { type: 'string' },
    recommendations: { type: 'string' },
    preventive_tips: { type: 'string' },
  },
  required: ['health_score', 'issues', 'diagnosis', 'recommendations', 'preventive_tips'],
} as const;

/**
 * Run a Gemini vision health check against a base64 JPEG (inline, no upload
 * needed for the model). Returns parsed, normalised JSON. Throws on auth /
 * network errors.
 */
export async function analyzePlantHealth(base64Image: string): Promise<AIHealthResult> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) throw new Error('Missing EXPO_PUBLIC_GEMINI_API_KEY');

  const clean = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image;

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { inline_data: { mime_type: 'image/jpeg', data: clean } },
            { text: HEALTH_CHECK_PROMPT },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Gemini request failed (${res.status}): ${text}`);
  }

  const json = await res.json();
  const content: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) throw new Error('Empty response from the health-check model.');

  const parsed = JSON.parse(content) as Partial<AIHealthResult>;

  return {
    health_score: clampScore(parsed.health_score),
    issues: Array.isArray(parsed.issues) ? parsed.issues : [],
    diagnosis: parsed.diagnosis ?? 'No diagnosis returned.',
    recommendations: parsed.recommendations ?? '',
    preventive_tips: parsed.preventive_tips ?? '',
  };
}

function clampScore(score: unknown): number {
  const n = typeof score === 'number' ? score : Number(score);
  if (Number.isNaN(n)) return 5;
  return Math.max(1, Math.min(10, Math.round(n)));
}
