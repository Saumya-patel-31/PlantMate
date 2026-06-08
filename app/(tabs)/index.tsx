import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { PlantCard } from '@/components/PlantCard';
import { COLORS } from '@/constants/care';
import { needsAttentionToday } from '@/lib/dates';
import { usePlants } from '@/hooks/usePlants';
import type { Plant } from '@/types';

export default function Dashboard() {
  const router = useRouter();
  const { plants, loading, fetchPlants } = usePlants();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchPlants();
    setRefreshing(false);
  }, [fetchPlants]);

  const attention = plants.filter(needsAttentionToday);

  // Overdue plants float to the top of the main list.
  const sorted = [...plants].sort(
    (a, b) => Number(needsAttentionToday(b)) - Number(needsAttentionToday(a))
  );

  const open = (id: string) => router.push(`/plant/${id}`);

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
        <Text className="font-display-bold text-3xl text-forest">My Plants</Text>
        <View className="rounded-full bg-sage/40 px-3 py-1">
          <Text className="font-semibold text-sm text-forest">{plants.length}</Text>
        </View>
      </View>

      {loading && plants.length === 0 ? (
        <SkeletonList />
      ) : plants.length === 0 ? (
        <EmptyState
          emoji="🌱"
          title="No plants yet"
          subtitle="Add your first plant and let PlantMate identify it and build a care schedule."
          actionLabel="Add a plant"
          onAction={() => router.push('/(tabs)/add')}
        />
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(p) => p.id}
          contentContainerClassName="px-5 pb-28 pt-1"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.forest} />
          }
          ListHeaderComponent={
            attention.length > 0 ? <AttentionRow plants={attention} onOpen={open} /> : null
          }
          renderItem={({ item }) => <PlantCard plant={item} onPress={() => open(item.id)} />}
        />
      )}

      {/* FAB */}
      <Pressable
        onPress={() => router.push('/(tabs)/add')}
        className="absolute bottom-6 right-6 h-16 w-16 items-center justify-center rounded-full bg-forest shadow-lg active:opacity-80">
        <Text className="text-3xl text-white">＋</Text>
      </Pressable>
    </SafeAreaView>
  );
}

function AttentionRow({ plants, onOpen }: { plants: Plant[]; onOpen: (id: string) => void }) {
  return (
    <View className="mb-3">
      <Text className="mb-2 font-semibold text-sm uppercase tracking-wide text-critical">
        Needs attention today
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {plants.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => onOpen(p.id)}
            className="mr-3 w-28 items-center rounded-2xl bg-white p-2 shadow-sm active:opacity-90">
            {p.photo_url ? (
              <Image source={{ uri: p.photo_url }} className="h-20 w-24 rounded-xl bg-cream" />
            ) : (
              <View className="h-20 w-24 items-center justify-center rounded-xl bg-sage/30">
                <Text className="text-2xl">🌱</Text>
              </View>
            )}
            <Text className="mt-1.5 font-medium text-xs text-bark" numberOfLines={1}>
              {p.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function SkeletonList() {
  return (
    <View className="px-5 pt-1">
      {[0, 1, 2, 3].map((i) => (
        <View key={i} className="mb-3 h-24 flex-row items-center rounded-3xl bg-white p-3">
          <View className="h-20 w-20 rounded-2xl bg-cream" />
          <View className="ml-4 flex-1">
            <View className="h-4 w-2/3 rounded-full bg-cream" />
            <View className="mt-2 h-3 w-1/3 rounded-full bg-cream" />
            <View className="mt-3 h-5 w-24 rounded-full bg-cream" />
          </View>
        </View>
      ))}
    </View>
  );
}
