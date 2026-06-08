import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { ReminderItem } from '@/components/ReminderItem';
import { COLORS } from '@/constants/care';
import { useReminders, type ReminderFilter } from '@/hooks/useReminders';

const FILTERS: { key: ReminderFilter; label: string }[] = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'completed', label: 'Completed' },
];

export default function Reminders() {
  const { loading, fetchReminders, filtered, complete, snooze } = useReminders();
  const [filter, setFilter] = useState<ReminderFilter>('upcoming');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchReminders();
    setRefreshing(false);
  }, [fetchReminders]);

  const data = filtered(filter);

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={['top']}>
      <Text className="px-5 pb-2 pt-2 font-display-bold text-3xl text-forest">Reminders</Text>

      {/* Segmented control */}
      <View className="mx-5 mb-3 flex-row rounded-2xl bg-white p-1 shadow-sm">
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setFilter(f.key)}
            className={`flex-1 items-center rounded-xl py-2 ${filter === f.key ? 'bg-forest' : ''}`}>
            <Text
              className={`font-semibold text-sm ${filter === f.key ? 'text-white' : 'text-bark/60'}`}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {data.length === 0 ? (
        <EmptyState
          emoji="✅"
          title={filter === 'completed' ? 'Nothing completed yet' : 'All caught up!'}
          subtitle={
            filter === 'completed'
              ? 'Completed reminders will show up here.'
              : 'No care tasks waiting. Your plants are happy.'
          }
        />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(r) => r.id}
          contentContainerClassName="px-5 pb-10"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.forest} />
          }
          renderItem={({ item }) => (
            <ReminderItem
              reminder={item}
              onComplete={() => complete(item)}
              onSnooze={() => snooze(item)}
            />
          )}
        />
      )}

      {filter !== 'completed' && data.length > 0 ? (
        <Text className="px-5 pb-3 text-center font-sans text-xs text-bark/40">
          Swipe right to complete · swipe left to snooze 2 days
        </Text>
      ) : null}
    </SafeAreaView>
  );
}
