import { useCallback, useEffect, useState } from 'react';

import { CARE_ACTIONS } from '@/constants/care';
import { deriveHealthStatus } from '@/lib/dates';
import { scheduleReminder } from '@/lib/notifications';
import { scheduleCareReminder } from '@/lib/reminders';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { usePlantStore } from '@/stores/plantStore';
import type { Plant, Reminder } from '@/types';

export type ReminderWithPlant = Reminder & {
  plant: { name: string; photo_url: string | null } | null;
};

export type ReminderFilter = 'upcoming' | 'overdue' | 'completed';

export function useReminders() {
  const userId = useAuthStore((s) => s.user?.id);
  const getPlant = usePlantStore((s) => s.getById);
  const upsertPlant = usePlantStore((s) => s.upsertPlant);
  const [reminders, setReminders] = useState<ReminderWithPlant[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchReminders = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data } = await supabase
      .from('reminders')
      .select('*, plant:plants(name, photo_url)')
      .eq('user_id', userId)
      .order('due_at', { ascending: true });
    setReminders((data ?? []) as ReminderWithPlant[]);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    if (userId) fetchReminders();
  }, [userId, fetchReminders]);

  const filtered = useCallback(
    (filter: ReminderFilter): ReminderWithPlant[] => {
      const now = Date.now();
      return reminders.filter((r) => {
        if (filter === 'completed') return r.is_completed;
        if (r.is_completed) return false;
        const overdue = new Date(r.due_at).getTime() < now;
        return filter === 'overdue' ? overdue : !overdue;
      });
    },
    [reminders]
  );

  /** Mark a reminder done, log the matching care action, and reschedule. */
  const complete = useCallback(
    async (reminder: ReminderWithPlant): Promise<void> => {
      if (!userId) return;

      await supabase
        .from('reminders')
        .update({ is_completed: true, sent_at: new Date().toISOString() })
        .eq('id', reminder.id);

      const meta = CARE_ACTIONS.find((a) => a.reminder === reminder.type);
      const plant = getPlant(reminder.plant_id);

      if (meta && plant) {
        const at = new Date().toISOString();
        // Log the care action.
        await supabase.from('care_logs').insert({
          plant_id: plant.id,
          user_id: userId,
          action: meta.action,
          notes: 'Completed from reminder',
        });
        // Bump the relevant last_*_at and reschedule the next reminder.
        if (meta.field) {
          const patched = { ...plant, [meta.field]: at } as Plant;
          const health_status = deriveHealthStatus(patched);
          const { data: updated } = await supabase
            .from('plants')
            .update({ [meta.field]: at, health_status, updated_at: at })
            .eq('id', plant.id)
            .select()
            .single();
          if (updated) {
            upsertPlant(updated as Plant);
            await scheduleCareReminder(updated as Plant, reminder.type);
          }
        }
      }

      await fetchReminders();
    },
    [userId, getPlant, upsertPlant, fetchReminders]
  );

  /** Push a reminder's due date out by `days` (default 2) and reschedule. */
  const snooze = useCallback(
    async (reminder: ReminderWithPlant, days = 2): Promise<void> => {
      const newDue = new Date(new Date(reminder.due_at).getTime() + days * 86400000);
      await supabase
        .from('reminders')
        .update({ due_at: newDue.toISOString() })
        .eq('id', reminder.id);
      if (reminder.plant) {
        await scheduleReminder(
          reminder.plant_id,
          reminder.plant.name,
          reminder.type,
          newDue.toISOString()
        );
      }
      await fetchReminders();
    },
    [fetchReminders]
  );

  return { reminders, loading, fetchReminders, filtered, complete, snooze };
}
