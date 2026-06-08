import { Text, View } from 'react-native';

import type { AIHealthResult } from '@/types';
import { HealthRing } from './HealthRing';

type Props = {
  result: AIHealthResult;
};

/** Renders an AI health-check result: score ring, issue chips, diagnosis, advice. */
export function HealthCheckResult({ result }: Props) {
  return (
    <View className="rounded-3xl bg-white p-5 shadow-sm">
      <View className="flex-row items-center">
        <HealthRing score={result.health_score} />
        <View className="ml-4 flex-1">
          <Text className="font-display text-xl text-forest">Health Score</Text>
          <Text className="mt-1 font-sans text-sm text-bark/60">
            {result.health_score >= 7
              ? 'Looking healthy!'
              : result.health_score >= 4
                ? 'Needs some attention.'
                : 'Needs urgent care.'}
          </Text>
        </View>
      </View>

      {result.issues.length > 0 ? (
        <View className="mt-4 flex-row flex-wrap">
          {result.issues.map((issue, i) => (
            <View key={i} className="mb-2 mr-2 rounded-full bg-critical/15 px-3 py-1">
              <Text className="font-medium text-xs text-critical">{issue}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <Section title="Diagnosis" body={result.diagnosis} />
      <Section title="What to do" body={result.recommendations} />
      {result.preventive_tips ? (
        <Section title="Preventive tips" body={result.preventive_tips} />
      ) : null}
    </View>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  if (!body) return null;
  return (
    <View className="mt-4">
      <Text className="font-semibold text-sm uppercase tracking-wide text-leaf">{title}</Text>
      <Text className="mt-1 font-sans text-[15px] leading-6 text-bark">{body}</Text>
    </View>
  );
}

export default HealthCheckResult;
