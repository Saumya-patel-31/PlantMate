import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { COLORS } from '@/constants/care';

type Props = {
  /** Score from 1 to 10. */
  score: number;
  size?: number;
  strokeWidth?: number;
};

function colorForScore(score: number): string {
  if (score <= 3) return COLORS.critical;
  if (score <= 6) return COLORS.attention;
  return COLORS.healthy;
}

/** Circular progress ring showing a 1–10 health score. */
export function HealthRing({ score, size = 96, strokeWidth = 9 }: Props) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, score / 10));
  const dash = circumference * pct;
  const color = colorForScore(score);

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#E5E0D8"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${dash} ${circumference}`}
          // Start the arc at 12 o'clock.
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View className="items-center">
        <Text style={{ color }} className="font-display-bold text-2xl">
          {score}
        </Text>
        <Text className="-mt-1 font-sans text-[10px] text-bark/50">/ 10</Text>
      </View>
    </View>
  );
}

export default HealthRing;
