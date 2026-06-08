import { scheduleReminder } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';
import { getNextDueDate } from '@/lib/dates';
import type { Plant, ReminderType } from '@/types';

// Maps a reminder type to the plant fields that drive its schedule.
const SCHEDULE: Partial<
  Record<ReminderType, { last: keyof Plant; freq: keyof Plant }>
> = {
  water: { last: 'last_watered_at', freq: 'watering_frequency_days' },
  fertilize: { last: 'last_fertilized_at', freq: 'fertilize_frequency_days' },
  repot: { last: 'last_repotted_at', freq: 'repot_frequency_days' },
};

/**
 * (Re)schedule one care reminder for a plant: writes a row to `reminders`
 * (replacing any pending one of the same type) and schedules a matching local
 * notification. Returns the due date used.
 */
export async function scheduleCareReminder(plant: Plant, type: ReminderType): Promise<Date> {
  const cfg = SCHEDULE[type];
  const due = cfg
    ? getNextDueDate(plant[cfg.last] as string | null, plant[cfg.freq] as number)
    : getNextDueDate(null, 7);

  // Clear any pending (not yet completed) reminder of this type, then insert.
  await supabase
    .from('reminders')
    .delete()
    .eq('plant_id', plant.id)
    .eq('type', type)
    .eq('is_completed', false);

  await supabase.from('reminders').insert({
    plant_id: plant.id,
    user_id: plant.user_id,
    type,
    due_at: due.toISOString(),
  });

  await scheduleReminder(plant.id, plant.name, type, due.toISOString());
  return due;
}

/** Schedule the standard water/fertilize/repot reminders for a new plant. */
export async function scheduleInitialReminders(plant: Plant): Promise<void> {
  await Promise.all(
    (['water', 'fertilize', 'repot'] as ReminderType[]).map((t) =>
      scheduleCareReminder(plant, t)
    )
  );
}
