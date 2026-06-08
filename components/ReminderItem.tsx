import { Image, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';

import { REMINDER_ICONS, REMINDER_LABELS } from '@/constants/care';
import { countdownLabel } from '@/lib/dates';
import type { ReminderWithPlant } from '@/hooks/useReminders';

type Props = {
  reminder: ReminderWithPlant;
  onComplete: () => void;
  onSnooze: () => void;
};

export function ReminderItem({ reminder, onComplete, onSnooze }: Props) {
  const days = daysFromNow(reminder.due_at);

  return (
    <Swipeable
      renderLeftActions={() => (
        <View className="my-1 justify-center rounded-2xl bg-leaf px-6">
          <Text className="font-semibold text-white">✓ Done</Text>
        </View>
      )}
      renderRightActions={() => (
        <View className="my-1 justify-center rounded-2xl bg-attention px-6">
          <Text className="font-semibold text-bark">＋2d Snooze</Text>
        </View>
      )}
      onSwipeableOpen={(direction) => {
        if (direction === 'left') onComplete();
        else onSnooze();
      }}
      leftThreshold={64}
      rightThreshold={64}>
      <View className="mb-2 flex-row items-center rounded-2xl bg-white p-3 shadow-sm">
        {reminder.plant?.photo_url ? (
          <Image
            source={{ uri: reminder.plant.photo_url }}
            className="h-12 w-12 rounded-xl bg-cream"
            resizeMode="cover"
          />
        ) : (
          <View className="h-12 w-12 items-center justify-center rounded-xl bg-sage/30">
            <Text className="text-xl">{REMINDER_ICONS[reminder.type]}</Text>
          </View>
        )}
        <View className="ml-3 flex-1">
          <Text className="font-semibold text-base text-bark" numberOfLines={1}>
            {reminder.plant?.name ?? 'Plant'}
          </Text>
          <Text className="font-sans text-sm text-bark/60">
            {REMINDER_ICONS[reminder.type]} {REMINDER_LABELS[reminder.type]}
          </Text>
        </View>
        <Text
          className={`font-medium text-xs ${days < 0 ? 'text-critical' : 'text-bark/50'}`}>
          {countdownLabel(days)}
        </Text>
      </View>
    </Swipeable>
  );
}

function daysFromNow(iso: string): number {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

export default ReminderItem;
