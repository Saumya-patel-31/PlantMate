import { Text, View } from 'react-native';

import { countdownLabel, dueColorBucket } from '@/lib/dates';

type Props = {
  days: number;
  /** Optional leading icon, e.g. 💧 */
  icon?: string;
  label?: string;
};

const BUCKET_STYLES = {
  green: { bg: 'bg-sage/40', text: 'text-forest' },
  yellow: { bg: 'bg-attention/30', text: 'text-bark' },
  red: { bg: 'bg-critical/20', text: 'text-critical' },
} as const;

/** Pill showing how long until (or how overdue) a care action is. */
export function CareStatusBadge({ days, icon, label }: Props) {
  const bucket = dueColorBucket(days);
  const style = BUCKET_STYLES[bucket];
  return (
    <View className={`flex-row items-center self-start rounded-full px-2.5 py-1 ${style.bg}`}>
      {icon ? <Text className="mr-1 text-xs">{icon}</Text> : null}
      <Text className={`font-medium text-xs ${style.text}`}>
        {label ? `${label} · ` : ''}
        {countdownLabel(days)}
      </Text>
    </View>
  );
}

export default CareStatusBadge;
