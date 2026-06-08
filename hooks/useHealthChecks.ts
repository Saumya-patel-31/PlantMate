import { useCallback, useEffect, useState } from 'react';

import { analyzePlantHealth } from '@/lib/gemini';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { usePlantStore } from '@/stores/plantStore';
import type { HealthCheck, HealthStatus, Plant } from '@/types';

function statusFromScore(score: number): HealthStatus {
  if (score <= 3) return 'critical';
  if (score <= 6) return 'needs_attention';
  return 'healthy';
}

export function useHealthChecks(plantId?: string) {
  const userId = useAuthStore((s) => s.user?.id);
  const upsertPlant = usePlantStore((s) => s.upsertPlant);
  const [checks, setChecks] = useState<HealthCheck[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchChecks = useCallback(async () => {
    if (!plantId) return;
    setLoading(true);
    const { data } = await supabase
      .from('health_checks')
      .select('*')
      .eq('plant_id', plantId)
      .order('checked_at', { ascending: false });
    setChecks((data ?? []) as HealthCheck[]);
    setLoading(false);
  }, [plantId]);

  useEffect(() => {
    if (plantId) fetchChecks();
  }, [plantId, fetchChecks]);

  /**
   * Run an AI health check: Gemini analyzes the inline base64 photo, while the
   * already-uploaded public URL is stored on the record for display. Persists
   * the result and updates the plant's health_status.
   */
  const runHealthCheck = useCallback(
    async (plant: Plant, publicPhotoUrl: string, base64: string): Promise<HealthCheck> => {
      if (!userId) throw new Error('Not signed in');

      const ai = await analyzePlantHealth(base64);

      const { data, error } = await supabase
        .from('health_checks')
        .insert({
          plant_id: plant.id,
          user_id: userId,
          photo_url: publicPhotoUrl,
          ai_diagnosis: ai.diagnosis,
          ai_recommendations: `${ai.recommendations}\n\nPreventive tips: ${ai.preventive_tips}`,
          health_score: ai.health_score,
          issues_detected: ai.issues,
        })
        .select()
        .single();
      if (error) throw error;

      // Reflect the score in the plant's overall status.
      const health_status = statusFromScore(ai.health_score);
      const { data: updated } = await supabase
        .from('plants')
        .update({ health_status, updated_at: new Date().toISOString() })
        .eq('id', plant.id)
        .select()
        .single();
      if (updated) upsertPlant(updated as Plant);

      const check = data as HealthCheck;
      setChecks((prev) => [check, ...prev]);
      return check;
    },
    [userId, upsertPlant]
  );

  return { checks, loading, fetchChecks, runHealthCheck };
}
