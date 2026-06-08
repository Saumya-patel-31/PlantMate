import { Image, Text, View } from 'react-native';

import { CARE_ACTIONS } from '@/constants/care';
import { formatDateTime } from '@/lib/dates';
import type { CareLog } from '@/types';

export function CareLogItem({ log }: { log: CareLog }) {
  const meta = CARE_ACTIONS.find((a) => a.action === log.action);
  return (
    <View className="mb-3 flex-row rounded-2xl bg-white p-3 shadow-sm">
      <View className="h-10 w-10 items-center justify-center rounded-full bg-sage/30">
        <Text className="text-lg">{meta?.icon ?? '📝'}</Text>
      </View>
      <View className="ml-3 flex-1">
        <Text className="font-semibold text-base text-bark">{meta?.label ?? log.action}</Text>
        <Text className="font-sans text-xs text-bark/50">{formatDateTime(log.logged_at)}</Text>
        {log.notes ? (
          <Text className="mt-1 font-sans text-sm text-bark/80">{log.notes}</Text>
        ) : null}
        {log.photo_url ? (
          <Image
            source={{ uri: log.photo_url }}
            className="mt-2 h-32 w-32 rounded-xl bg-cream"
            resizeMode="cover"
          />
        ) : null}
      </View>
    </View>
  );
}

export default CareLogItem;
