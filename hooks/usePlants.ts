import { useCallback, useEffect, useState } from 'react';

import { cancelAllForPlant } from '@/lib/notifications';
import { scheduleInitialReminders } from '@/lib/reminders';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { usePlantStore } from '@/stores/plantStore';
import type { Plant } from '@/types';

export type NewPlantInput = Omit<
  Plant,
  | 'id'
  | 'user_id'
  | 'created_at'
  | 'updated_at'
  | 'last_watered_at'
  | 'last_fertilized_at'
  | 'last_repotted_at'
  | 'health_status'
>;

export function usePlants() {
  const userId = useAuthStore((s) => s.user?.id);
  const { plants, setPlants, upsertPlant, removePlant } = usePlantStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPlants = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('plants')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setPlants((data ?? []) as Plant[]);
    setLoading(false);
  }, [userId, setPlants]);

  useEffect(() => {
    if (userId) fetchPlants();
  }, [userId, fetchPlants]);

  const addPlant = useCallback(
    async (input: NewPlantInput): Promise<Plant> => {
      if (!userId) throw new Error('Not signed in');
      const { data, error } = await supabase
        .from('plants')
        .insert({ ...input, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      const plant = data as Plant;
      upsertPlant(plant);
      await scheduleInitialReminders(plant);
      return plant;
    },
    [userId, upsertPlant]
  );

  const updatePlant = useCallback(
    async (id: string, patch: Partial<Plant>): Promise<Plant> => {
      const { data, error } = await supabase
        .from('plants')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      const plant = data as Plant;
      upsertPlant(plant);
      return plant;
    },
    [upsertPlant]
  );

  const deletePlant = useCallback(
    async (id: string): Promise<void> => {
      const { error } = await supabase.from('plants').delete().eq('id', id);
      if (error) throw error;
      removePlant(id);
      await cancelAllForPlant(id);
    },
    [removePlant]
  );

  return { plants, loading, error, fetchPlants, addPlant, updatePlant, deletePlant };
}
