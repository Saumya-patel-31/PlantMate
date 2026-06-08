import { Pressable, Text, View } from 'react-native';

type Props = {
  emoji?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
};

/** Friendly empty state with an emoji, copy and an optional CTA. */
export function EmptyState({ emoji = '🪴', title, subtitle, actionLabel, onAction }: Props) {
  return (
    <View className="flex-1 items-center justify-center px-10 py-16">
      <Text className="text-6xl">{emoji}</Text>
      <Text className="mt-4 text-center font-display text-2xl text-forest">{title}</Text>
      {subtitle ? (
        <Text className="mt-2 text-center font-sans text-base text-bark/70">{subtitle}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          className="mt-6 rounded-full bg-forest px-6 py-3 active:opacity-80">
          <Text className="font-semibold text-base text-white">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default EmptyState;
