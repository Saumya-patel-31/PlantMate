import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CareLogItem } from '@/components/CareLogItem';
import { HealthRing } from '@/components/HealthRing';
import { CARE_ACTIONS, COLORS, HEALTH_STATUS_META } from '@/constants/care';
import { countdownLabel, daysUntil, formatDate } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { useCareLogs } from '@/hooks/useCareLogs';
import { useHealthChecks } from '@/hooks/useHealthChecks';
import { usePlants } from '@/hooks/usePlants';
import { usePlantStore } from '@/stores/plantStore';
import type { CareAction, Plant } from '@/types';

type Tab = 'overview' | 'history' | 'health';

const QUICK_ACTIONS: CareAction[] = ['watered', 'fertilized', 'repotted', 'pruned'];

export default function PlantDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const storePlant = usePlantStore((s) => (id ? s.getById(id) : undefined));
  const upsertPlant = usePlantStore((s) => s.upsertPlant);
  const { deletePlant } = usePlants();
  const [plant, setPlant] = useState<Plant | undefined>(storePlant);
  const [tab, setTab] = useState<Tab>('overview');

  const { logs, logCare } = useCareLogs(id);
  const { checks } = useHealthChecks(id);

  // Deep-link / cold-start fallback: fetch the plant if it isn't in the store.
  useEffect(() => {
    setPlant(storePlant);
    if (!storePlant && id) {
      supabase
        .from('plants')
        .select('*')
        .eq('id', id)
        .single()
        .then(({ data }) => {
          if (data) {
            setPlant(data as Plant);
            upsertPlant(data as Plant);
          }
        });
    }
  }, [id, storePlant, upsertPlant]);

  if (!plant) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-cream">
        <Text className="text-bark/50">Loading plant…</Text>
      </SafeAreaView>
    );
  }

  async function onQuickAction(action: CareAction) {
    try {
      await logCare({ plant: plant!, action });
    } catch (e: any) {
      Alert.alert('Could not log', e?.message ?? 'Try again.');
    }
  }

  function confirmDelete() {
    Alert.alert('Delete plant', `Remove ${plant!.name}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deletePlant(plant!.id);
          router.back();
        },
      },
    ]);
  }

  const status = HEALTH_STATUS_META[plant.health_status] ?? HEALTH_STATUS_META.healthy;

  // Safe back: if there's no screen to pop to (deep link / cold start), go to
  // the dashboard instead of throwing "GO_BACK was not handled".
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={['top']}>
      {/* Header bar */}
      <View className="flex-row items-center justify-between px-4 py-2">
        <Pressable onPress={goBack} className="h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
          <Text className="text-lg">←</Text>
        </Pressable>
        <Pressable onPress={confirmDelete} className="h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
          <Text className="text-base">🗑</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerClassName="pb-12">
        {/* Hero */}
        <View className="px-5">
          {plant.photo_url ? (
            <Image source={{ uri: plant.photo_url }} className="h-60 w-full rounded-3xl bg-cream" resizeMode="cover" />
          ) : (
            <View className="h-60 w-full items-center justify-center rounded-3xl bg-sage/30">
              <Text className="text-6xl">🪴</Text>
            </View>
          )}
          <View className="mt-3 flex-row items-center">
            <Text className="flex-1 font-display-bold text-3xl text-forest">{plant.name}</Text>
            <View className="flex-row items-center rounded-full px-2.5 py-1" style={{ backgroundColor: status.color + '22' }}>
              <View className="mr-1.5 h-2 w-2 rounded-full" style={{ backgroundColor: status.color }} />
              <Text className="font-medium text-xs" style={{ color: status.color }}>{status.label}</Text>
            </View>
          </View>
          {plant.scientific_name ? (
            <Text className="font-sans text-sm italic text-bark/50">{plant.scientific_name}</Text>
          ) : null}
          {plant.location ? (
            <Text className="mt-0.5 font-sans text-sm text-bark/60">📍 {plant.location}</Text>
          ) : null}
        </View>

        {/* In-screen tabs */}
        <View className="mx-5 mt-4 flex-row rounded-2xl bg-white p-1 shadow-sm">
          {(['overview', 'history', 'health'] as Tab[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              className={`flex-1 items-center rounded-xl py-2 ${tab === t ? 'bg-forest' : ''}`}>
              <Text className={`font-semibold text-xs ${tab === t ? 'text-white' : 'text-bark/60'}`}>
                {t === 'overview' ? 'Overview' : t === 'history' ? 'Care History' : 'Health'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="px-5 pt-4">
          {tab === 'overview' && (
            <OverviewTab plant={plant} onQuickAction={onQuickAction} />
          )}

          {tab === 'history' && (
            <View>
              <Pressable
                onPress={() => router.push(`/plant/${plant.id}/care-log`)}
                className="mb-4 items-center rounded-2xl bg-forest py-3.5 active:opacity-80">
                <Text className="font-semibold text-base text-white">＋ Log Care Action</Text>
              </Pressable>
              {logs.length === 0 ? (
                <Text className="mt-6 text-center font-sans text-bark/50">No care logged yet.</Text>
              ) : (
                logs.map((log) => <CareLogItem key={log.id} log={log} />)
              )}
            </View>
          )}

          {tab === 'health' && (
            <View>
              <Pressable
                onPress={() => router.push(`/plant/${plant.id}/health-check`)}
                className="mb-4 items-center rounded-2xl bg-leaf py-3.5 active:opacity-80">
                <Text className="font-semibold text-base text-white">🩺 Run Health Check</Text>
              </Pressable>
              {checks.length === 0 ? (
                <Text className="mt-6 text-center font-sans text-bark/50">
                  No health checks yet. Snap a photo to get an AI assessment.
                </Text>
              ) : (
                checks.map((c) => (
                  <View key={c.id} className="mb-3 rounded-2xl bg-white p-4 shadow-sm">
                    <View className="flex-row items-center">
                      <HealthRing score={c.health_score ?? 5} size={56} strokeWidth={6} />
                      <View className="ml-3 flex-1">
                        <Text className="font-sans text-xs text-bark/50">{formatDate(c.checked_at)}</Text>
                        {c.issues_detected && c.issues_detected.length > 0 ? (
                          <Text className="mt-1 font-medium text-sm text-bark" numberOfLines={2}>
                            {c.issues_detected.join(', ')}
                          </Text>
                        ) : (
                          <Text className="mt-1 font-medium text-sm text-leaf">No issues detected</Text>
                        )}
                      </View>
                    </View>
                    {c.ai_diagnosis ? (
                      <ExpandableText label="Diagnosis" text={c.ai_diagnosis} />
                    ) : null}
                    {c.ai_recommendations ? (
                      <ExpandableText label="Recommendations" text={c.ai_recommendations} />
                    ) : null}
                  </View>
                ))
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function OverviewTab({ plant, onQuickAction }: { plant: Plant; onQuickAction: (a: CareAction) => void }) {
  return (
    <View>
      {/* Care schedule */}
      <View className="mb-4 rounded-3xl bg-white p-4 shadow-sm">
        <Text className="mb-3 font-semibold text-sm uppercase tracking-wide text-leaf">Care schedule</Text>
        <ScheduleRow icon="💧" label="Water" days={daysUntil(plant, 'water')} />
        <ScheduleRow icon="🌿" label="Fertilize" days={daysUntil(plant, 'fertilize')} />
        <ScheduleRow icon="🪴" label="Repot" days={daysUntil(plant, 'repot')} last />
      </View>

      {/* Quick actions */}
      <Text className="mb-2 font-semibold text-sm uppercase tracking-wide text-leaf">Quick log</Text>
      <View className="mb-4 flex-row flex-wrap justify-between">
        {QUICK_ACTIONS.map((action) => {
          const meta = CARE_ACTIONS.find((a) => a.action === action)!;
          return (
            <Pressable
              key={action}
              onPress={() => onQuickAction(action)}
              className="mb-3 w-[48%] flex-row items-center justify-center rounded-2xl bg-white py-3.5 shadow-sm active:opacity-80">
              <Text className="text-xl">{meta.icon}</Text>
              <Text className="ml-2 font-semibold text-base text-bark">{meta.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Info accordions */}
      {plant.description ? <Accordion title="About" body={plant.description} defaultOpen /> : null}
      {plant.uses ? <Accordion title="How to Use" body={plant.uses} /> : null}
      <Accordion
        title="Care Guide"
        body={[
          plant.sunlight_needs ? `☀️ Light: ${plant.sunlight_needs}` : null,
          `💧 Water every ${plant.watering_frequency_days} days`,
          `🌿 Fertilize every ${plant.fertilize_frequency_days} days`,
          `🪴 Repot every ${plant.repot_frequency_days} days`,
          plant.care_summary,
        ]
          .filter(Boolean)
          .join('\n')}
      />
      {plant.toxicity ? <Accordion title="⚠️ Toxicity Warning" body={plant.toxicity} warning /> : null}
      {plant.notes ? <Accordion title="My Notes" body={plant.notes} /> : null}
      {plant.date_acquired ? (
        <Text className="mt-2 text-center font-sans text-xs text-bark/40">
          Acquired {formatDate(plant.date_acquired)}
        </Text>
      ) : null}
    </View>
  );
}

function ScheduleRow({ icon, label, days, last }: { icon: string; label: string; days: number; last?: boolean }) {
  const overdue = days < 0;
  return (
    <View className={`flex-row items-center justify-between py-2 ${last ? '' : 'border-b border-cream'}`}>
      <Text className="font-sans text-base text-bark">{icon} {label}</Text>
      <Text className="font-semibold text-sm" style={{ color: overdue ? COLORS.critical : COLORS.forest }}>
        {countdownLabel(days)}
      </Text>
    </View>
  );
}

function Accordion({ title, body, defaultOpen, warning }: { title: string; body: string; defaultOpen?: boolean; warning?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <View className={`mb-3 rounded-2xl p-4 shadow-sm ${warning ? 'bg-critical/10' : 'bg-white'}`}>
      <Pressable onPress={() => setOpen((o) => !o)} className="flex-row items-center justify-between">
        <Text className={`font-display text-lg ${warning ? 'text-critical' : 'text-bark'}`}>{title}</Text>
        <Text className="text-bark/40">{open ? '▾' : '▸'}</Text>
      </Pressable>
      {open ? <Text className="mt-2 font-sans text-[15px] leading-6 text-bark/80">{body}</Text> : null}
    </View>
  );
}

function ExpandableText({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable onPress={() => setOpen((o) => !o)} className="mt-3">
      <Text className="font-semibold text-xs uppercase tracking-wide text-leaf">{label} {open ? '▾' : '▸'}</Text>
      {open ? <Text className="mt-1 font-sans text-sm leading-5 text-bark/80">{text}</Text> : null}
    </Pressable>
  );
}
