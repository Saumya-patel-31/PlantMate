// TypeScript types mirroring the Supabase database schema.

export type HealthStatus = 'healthy' | 'needs_attention' | 'critical';

export type CareAction =
  | 'watered'
  | 'fertilized'
  | 'repotted'
  | 'pruned'
  | 'treated'
  | 'other';

export type ReminderType = 'water' | 'fertilize' | 'repot' | 'prune' | 'health_check';

export type Plant = {
  id: string;
  user_id: string;
  name: string;
  scientific_name: string | null;
  common_name: string | null;
  family: string | null;
  photo_url: string | null;
  description: string | null;
  care_summary: string | null;
  uses: string | null;
  toxicity: string | null;
  sunlight_needs: string | null;
  watering_frequency_days: number;
  fertilize_frequency_days: number;
  repot_frequency_days: number;
  location: string | null;
  date_acquired: string | null;
  last_watered_at: string | null;
  last_fertilized_at: string | null;
  last_repotted_at: string | null;
  health_status: HealthStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type CareLog = {
  id: string;
  plant_id: string;
  user_id: string;
  action: CareAction;
  notes: string | null;
  photo_url: string | null;
  logged_at: string;
};

export type HealthCheck = {
  id: string;
  plant_id: string;
  user_id: string;
  photo_url: string;
  ai_diagnosis: string | null;
  ai_recommendations: string | null;
  health_score: number | null;
  issues_detected: string[] | null;
  checked_at: string;
};

export type Reminder = {
  id: string;
  plant_id: string;
  user_id: string;
  type: ReminderType;
  due_at: string;
  sent_at: string | null;
  is_completed: boolean;
  created_at: string;
};

export type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  expo_push_token: string | null;
  created_at: string;
};

// ---------------------------------------------------------------------------
// API helper shapes
// ---------------------------------------------------------------------------

/** Normalised result returned by lib/plantId.ts from a Plant.id identification. */
export type PlantSuggestion = {
  scientific_name: string;
  common_name: string | null;
  family: string | null;
  probability: number; // 0-1
  thumbnail: string | null;
  description: string | null;
  care_summary: string | null;
  uses: string | null;
  toxicity: string | null;
  sunlight_needs: string | null;
  watering_frequency_days: number;
};

/** Parsed JSON returned by the GPT-4o health-check prompt. */
export type AIHealthResult = {
  health_score: number;
  issues: string[];
  diagnosis: string;
  recommendations: string;
  preventive_tips: string;
};
