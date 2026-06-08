import type { Plant } from '@/types';

const DAY_MS = 1000 * 60 * 60 * 24;

/** When the next action is due, given the last time it happened and its frequency. */
export function getNextDueDate(lastActionAt: string | null, frequencyDays: number): Date {
  const base = lastActionAt ? new Date(lastActionAt) : new Date();
  return new Date(base.getTime() + frequencyDays * DAY_MS);
}

/** Whole days until the next action is due. Negative means overdue. */
export function getDaysUntilDue(lastActionAt: string | null, frequencyDays: number): number {
  const due = getNextDueDate(lastActionAt, frequencyDays);
  return Math.ceil((due.getTime() - Date.now()) / DAY_MS);
}

export type CareKind = 'water' | 'fertilize' | 'repot';

const FIELD_BY_KIND: Record<CareKind, keyof Plant> = {
  water: 'last_watered_at',
  fertilize: 'last_fertilized_at',
  repot: 'last_repotted_at',
};

const FREQ_BY_KIND: Record<CareKind, keyof Plant> = {
  water: 'watering_frequency_days',
  fertilize: 'fertilize_frequency_days',
  repot: 'repot_frequency_days',
};

export function daysUntil(plant: Plant, kind: CareKind): number {
  return getDaysUntilDue(
    plant[FIELD_BY_KIND[kind]] as string | null,
    plant[FREQ_BY_KIND[kind]] as number
  );
}

export function nextDue(plant: Plant, kind: CareKind): Date {
  return getNextDueDate(
    plant[FIELD_BY_KIND[kind]] as string | null,
    plant[FREQ_BY_KIND[kind]] as number
  );
}

/** The most urgent of water/fertilize for badge display on the dashboard. */
export function soonestCare(plant: Plant): { kind: CareKind; days: number } {
  const water = { kind: 'water' as CareKind, days: daysUntil(plant, 'water') };
  const fertilize = { kind: 'fertilize' as CareKind, days: daysUntil(plant, 'fertilize') };
  return water.days <= fertilize.days ? water : fertilize;
}

/** True if any of water/fertilize/repot is due today or overdue. */
export function needsAttentionToday(plant: Plant): boolean {
  return (['water', 'fertilize', 'repot'] as CareKind[]).some((k) => daysUntil(plant, k) <= 0);
}

/** Badge color bucket from a "days until due" number. */
export function dueColorBucket(days: number): 'green' | 'yellow' | 'red' {
  if (days < 0) return 'red';
  if (days <= 2) return 'yellow';
  return 'green';
}

/** Human label for a countdown, e.g. "Overdue 2d", "Due today", "in 5d". */
export function countdownLabel(days: number): string {
  if (days < 0) return `Overdue ${Math.abs(days)}d`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Tomorrow';
  return `in ${days}d`;
}

/**
 * Derive a plant's overall health status from its care schedule and latest
 * AI health score. Mirrors the rules in the spec.
 */
export function deriveHealthStatus(plant: Plant, latestScore?: number | null): 'healthy' | 'needs_attention' | 'critical' {
  const worstOverdue = Math.min(
    daysUntil(plant, 'water'),
    daysUntil(plant, 'fertilize'),
    daysUntil(plant, 'repot')
  );
  const overdueDays = worstOverdue < 0 ? Math.abs(worstOverdue) : 0;

  if (overdueDays > 7 || (latestScore != null && latestScore <= 3)) return 'critical';
  if (overdueDays > 2 || (latestScore != null && latestScore >= 4 && latestScore <= 6)) {
    return 'needs_attention';
  }
  return 'healthy';
}

/** Format an ISO timestamp as a short friendly date, e.g. "Jun 8, 2026". */
export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/** Format an ISO timestamp with time, e.g. "Jun 8, 3:42 PM". */
export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
