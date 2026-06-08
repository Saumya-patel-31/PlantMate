import { useCallback, useEffect, useState } from 'react';

import { CARE_ACTIONS } from '@/constants/care';
import { deriveHealthStatus } from '@/lib/dates';
import { scheduleCareReminder } from '@/lib/reminders';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { usePlantStore } from '@/stores/plantStore';
import type { CareAction, CareLog, Plant } from '@/types';

export type LogCareInput = {
  plant: Plant;
  action: CareAction;
  notes?: string | null;
  photo_url?: string | null;
  loggedAt?: Date;
};

export function useCareLogs(plantId?: string) {
  const userId = useAuthStore((s) => s.user?.id);
  const upsertPlant = usePlantStore((s) => s.upsertPlant);
  const [logs, setLogs] = useState<CareLog[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLogs = useCallback(async () => {
    if (!plantId) return;
    setLoading(true);
    const { data } = await supabase
      .from('care_logs')
      .select('*')
      .eq('plant_id', plantId)
      .order('logged_at', { ascending: false });
    setLogs((data ?? []) as CareLog[]);
    setLoading(false);
  }, [plantId]);

  useEffect(() => {
    if (plantId) fetchLogs();
  }, [plantId, fetchLogs]);

  const logCare = useCallback(
    async ({ plant, action, notes, photo_url, loggedAt }: LogCareInput): Promise<CareLog> => {
      if (!userId) throw new Error('Not signed in');
      const at = (loggedAt ?? new Date()).toISOString();

      // 1. Write the care log.
      const { data, error } = await supabase
        .from('care_logs')
        .insert({
          plant_id: plant.id,
          user_id: userId,
          action,
          notes: notes ?? null,
          photo_url: photo_url ?? null,
          logged_at: at,
        })
        .select()
        .single();
      if (error) throw error;

      // 2. If this action tracks a last_*_at column, bump it + recompute health.
      const meta = CARE_ACTIONS.find((a) => a.action === action);
      if (meta?.field) {
        const patched: Plant = { ...plant, [meta.field]: at } as Plant;
        const health_status = deriveHealthStatus(patched);
        const { data: updated } = await supabase
          .from('plants')
          .update({ [meta.field]: at, health_status, updated_at: at })
          .eq('id', plant.id)
          .select()
          .single();
        if (updated) {
          upsertPlant(updated as Plant);
          // 3. Reschedule the matching reminder from the new baseline.
          if (meta.reminder) await scheduleCareReminder(updated as Plant, meta.reminder);
        }
      }

      const log = data as CareLog;
      setLogs((prev) => [log, ...prev]);
      return log;
    },
    [userId, upsertPlant]
  );

  return { logs, loading, fetchLogs, logCare };
}
