import { Image, Pressable, Text, View } from 'react-native';

import { HEALTH_STATUS_META } from '@/constants/care';
import { soonestCare } from '@/lib/dates';
import type { Plant } from '@/types';
import { CareStatusBadge } from './CareStatusBadge';

type Props = {
  plant: Plant;
  onPress: () => void;
};

const CARE_ICON = { water: '💧', fertilize: '🌿', repot: '🪴' } as const;

export function PlantCard({ plant, onPress }: Props) {
  const soon = soonestCare(plant);
  const status = HEALTH_STATUS_META[plant.health_status] ?? HEALTH_STATUS_META.healthy;

  return (
    <Pressable
      onPress={onPress}
      className="mb-3 flex-row items-center rounded-3xl bg-white p-3 shadow-sm active:opacity-90">
      {plant.photo_url ? (
        <Image
          source={{ uri: plant.photo_url }}
          className="h-20 w-20 rounded-2xl bg-cream"
          resizeMode="cover"
        />
      ) : (
        <View className="h-20 w-20 items-center justify-center rounded-2xl bg-sage/30">
          <Text className="text-3xl">🌱</Text>
        </View>
      )}

      <View className="ml-4 flex-1">
        <View className="flex-row items-center">
          <Text className="flex-1 font-display text-lg text-bark" numberOfLines={1}>
            {plant.name}
          </Text>
          <View
            className="ml-2 h-3 w-3 rounded-full"
            style={{ backgroundColor: status.color }}
          />
        </View>
        {plant.common_name ? (
          <Text className="font-sans text-xs text-bark/50" numberOfLines={1}>
            {plant.common_name}
          </Text>
        ) : null}
        <View className="mt-2">
          <CareStatusBadge
            days={soon.days}
            icon={CARE_ICON[soon.kind]}
            label={soon.kind === 'water' ? 'Water' : 'Fertilize'}
          />
        </View>
      </View>
    </Pressable>
  );
}

export default PlantCard;
