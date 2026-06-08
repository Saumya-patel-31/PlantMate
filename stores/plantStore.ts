import { create } from 'zustand';

import type { Plant } from '@/types';

type PlantState = {
  plants: Plant[];
  loaded: boolean;

  setPlants: (plants: Plant[]) => void;
  upsertPlant: (plant: Plant) => void;
  removePlant: (id: string) => void;
  getById: (id: string) => Plant | undefined;
  reset: () => void;
};

export const usePlantStore = create<PlantState>((set, get) => ({
  plants: [],
  loaded: false,

  setPlants: (plants) => set({ plants, loaded: true }),

  upsertPlant: (plant) =>
    set((state) => {
      const idx = state.plants.findIndex((p) => p.id === plant.id);
      if (idx === -1) return { plants: [plant, ...state.plants] };
      const next = [...state.plants];
      next[idx] = plant;
      return { plants: next };
    }),

  removePlant: (id) => set((state) => ({ plants: state.plants.filter((p) => p.id !== id) })),

  getById: (id) => get().plants.find((p) => p.id === id),

  reset: () => set({ plants: [], loaded: false }),
}));
