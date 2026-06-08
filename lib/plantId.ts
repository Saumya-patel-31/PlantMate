import { DEFAULTS } from '@/constants/care';
import type { PlantSuggestion } from '@/types';

const ENDPOINT = 'https://api.plant.id/v3/identification';

// Plant.id response is loosely typed; we pull out just the fields we map.
type RawSuggestion = {
  name: string;
  probability: number;
  similar_images?: { url?: string; url_small?: string }[];
  details?: {
    common_names?: string[];
    taxonomy?: { family?: string };
    description?: { value?: string } | string;
    watering?: { min?: number; max?: number };
    best_light_condition?: string;
    best_watering?: string;
    toxicity?: string;
    edible_parts?: string[];
    common_uses?: string;
    propagation_methods?: string[];
  };
};

function asText(d: RawSuggestion['details']): string | null {
  if (!d) return null;
  const desc = d.description;
  if (!desc) return null;
  return typeof desc === 'string' ? desc : desc.value ?? null;
}

function buildUses(d: RawSuggestion['details']): string | null {
  if (!d) return null;
  const parts: string[] = [];
  if (d.edible_parts?.length) parts.push(`Edible parts: ${d.edible_parts.join(', ')}.`);
  if (d.common_uses) parts.push(d.common_uses);
  if (d.propagation_methods?.length) {
    parts.push(`Propagation: ${d.propagation_methods.join(', ')}.`);
  }
  return parts.length ? parts.join(' ') : null;
}

function wateringDays(d: RawSuggestion['details']): number {
  const w = d?.watering;
  if (w?.min != null && w?.max != null) return Math.round((w.min + w.max) / 2);
  if (w?.max != null) return w.max;
  if (w?.min != null) return w.min;
  return DEFAULTS.watering_frequency_days;
}

function normalize(s: RawSuggestion): PlantSuggestion {
  const d = s.details;
  return {
    scientific_name: s.name,
    common_name: d?.common_names?.[0] ?? null,
    family: d?.taxonomy?.family ?? null,
    probability: s.probability,
    thumbnail: s.similar_images?.[0]?.url_small ?? s.similar_images?.[0]?.url ?? null,
    description: asText(d),
    care_summary: d?.best_watering ?? null,
    uses: buildUses(d),
    toxicity: d?.toxicity ?? null,
    sunlight_needs: d?.best_light_condition ?? null,
    watering_frequency_days: wateringDays(d),
  };
}

/**
 * Identify a plant from a base64 JPEG. Returns the top suggestions (already
 * normalised to our `plants` shape). Throws on network / auth errors.
 */
export async function identifyPlant(base64Image: string): Promise<PlantSuggestion[]> {
  const apiKey = process.env.EXPO_PUBLIC_PLANT_ID_API_KEY;
  if (!apiKey) throw new Error('Missing EXPO_PUBLIC_PLANT_ID_API_KEY');

  const res = await fetch(
    `${ENDPOINT}?details=common_names,taxonomy,description,watering,best_light_condition,best_watering,toxicity,edible_parts,common_uses,propagation_methods`,
    {
      method: 'POST',
      headers: {
        'Api-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        images: [base64Image],
        similar_images: true,
        classification_level: 'species',
      }),
    }
  );

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Plant.id request failed (${res.status}): ${text}`);
  }

  const json = await res.json();
  const suggestions: RawSuggestion[] = json?.result?.classification?.suggestions ?? [];
  return suggestions.slice(0, 3).map(normalize);
}
