import type { CareAction, ReminderType } from '@/types';

// Brand palette (mirrors tailwind.config.js so non-NativeWind code can use it too).
export const COLORS = {
  forest: '#2D6A4F',
  leaf: '#52B788',
  sage: '#95D5B2',
  cream: '#F8F4EF',
  bark: '#40342B',
  healthy: '#52B788',
  attention: '#E9C46A',
  critical: '#E76F51',
  muted: '#8A857E',
};

// Default care frequencies (days) used when Plant.id gives us nothing.
export const DEFAULTS = {
  watering_frequency_days: 7,
  fertilize_frequency_days: 30,
  repot_frequency_days: 365,
};

export const WATERING_RANGE = { min: 1, max: 30 } as const;
export const FERTILIZE_RANGE = { min: 7, max: 90 } as const;

// Care actions shown in the log/quick-action UI.
export const CARE_ACTIONS: {
  action: CareAction;
  label: string;
  icon: string;
  // which last_*_at column on `plants` this action updates, if any
  field?: 'last_watered_at' | 'last_fertilized_at' | 'last_repotted_at';
  // which reminder this action satisfies, if any
  reminder?: ReminderType;
}[] = [
  { action: 'watered', label: 'Watered', icon: '💧', field: 'last_watered_at', reminder: 'water' },
  { action: 'fertilized', label: 'Fertilized', icon: '🌿', field: 'last_fertilized_at', reminder: 'fertilize' },
  { action: 'repotted', label: 'Repotted', icon: '🪴', field: 'last_repotted_at', reminder: 'repot' },
  { action: 'pruned', label: 'Pruned', icon: '✂️', reminder: 'prune' },
  { action: 'treated', label: 'Treated', icon: '💊' },
  { action: 'other', label: 'Other', icon: '📝' },
];

export const REMINDER_LABELS: Record<ReminderType, string> = {
  water: 'Water',
  fertilize: 'Fertilize',
  repot: 'Repot',
  prune: 'Prune',
  health_check: 'Health check',
};

export const REMINDER_ICONS: Record<ReminderType, string> = {
  water: '💧',
  fertilize: '🌿',
  repot: '🪴',
  prune: '✂️',
  health_check: '🩺',
};

export const HEALTH_STATUS_META = {
  healthy: { label: 'Healthy', color: COLORS.healthy },
  needs_attention: { label: 'Needs attention', color: COLORS.attention },
  critical: { label: 'Critical', color: COLORS.critical },
} as const;

// Friendly loading messages for AI calls.
export const LOADING_MESSAGES = {
  identify: 'Identifying your plant…',
  health: 'Analyzing health…',
  botanist: 'Consulting the botanist…',
};
