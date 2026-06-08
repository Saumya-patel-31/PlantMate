import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HealthCheckResult } from '@/components/HealthCheckResult';
import { LoadingOverlay } from '@/components/LoadingOverlay';
import { PhotoPicker, type PickedPhoto } from '@/components/PhotoPicker';
import { LOADING_MESSAGES } from '@/constants/care';
import { supabase } from '@/lib/supabase';
import { uploadPlantPhoto } from '@/lib/storage';
import { useHealthChecks } from '@/hooks/useHealthChecks';
import { useAuthStore } from '@/stores/authStore';
import { usePlantStore } from '@/stores/plantStore';
import type { AIHealthResult, Plant } from '@/types';

export default function HealthCheckScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id);
  const storePlant = usePlantStore((s) => (id ? s.getById(id) : undefined));
  const { runHealthCheck } = useHealthChecks(id);

  const [plant, setPlant] = useState<Plant | undefined>(storePlant);
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<AIHealthResult | null>(null);

  useEffect(() => {
    if (!storePlant && id) {
      supabase.from('plants').select('*').eq('id', id).single().then(({ data }) => {
        if (data) setPlant(data as Plant);
      });
    } else {
      setPlant(storePlant);
    }
  }, [id, storePlant]);

  async function onPhotoPicked(p: PickedPhoto) {
    setPhoto(p);
    if (!plant || !userId) {
      Alert.alert('Not ready', 'Plant or session missing.');
      return;
    }
    try {
      setBusy(LOADING_MESSAGES.health);
      const url = await uploadPlantPhoto(p.base64, userId);
      setBusy(LOADING_MESSAGES.botanist);
      const check = await runHealthCheck(plant, url, p.base64);
      setResult({
        health_score: check.health_score ?? 5,
        issues: check.issues_detected ?? [],
        diagnosis: check.ai_diagnosis ?? '',
        recommendations: check.ai_recommendations ?? '',
        preventive_tips: '',
      });
    } catch (e: any) {
      Alert.alert('Health check failed', e?.message ?? 'Please try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={['top']}>
      <View className="flex-row items-center px-4 py-2">
        <Pressable onPress={() => router.back()} className="h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
          <Text className="text-lg">←</Text>
        </Pressable>
        <Text className="ml-3 font-display-bold text-2xl text-forest">Health Check</Text>
      </View>

      <ScrollView contentContainerClassName="px-5 pb-12 pt-2">
        {!result ? (
          <>
            <Text className="mb-4 font-sans text-base text-bark/70">
              Take a clear photo showing any problem areas — yellowing leaves, spots, pests, or
              drooping. Our AI botanist will assess {plant?.name ?? 'your plant'}.
            </Text>
            <PhotoPicker value={photo} onPicked={onPhotoPicked} helper="Focus on the affected areas." />
          </>
        ) : (
          <>
            <HealthCheckResult result={result} />
            <Pressable
              onPress={() => {
                setResult(null);
                setPhoto(null);
              }}
              className="mt-4 items-center rounded-2xl bg-white py-3.5 shadow-sm active:opacity-80">
              <Text className="font-semibold text-base text-forest">Run another check</Text>
            </Pressable>
            <Pressable
              onPress={() => router.back()}
              className="mt-3 items-center rounded-2xl bg-forest py-3.5 active:opacity-80">
              <Text className="font-semibold text-base text-white">Done</Text>
            </Pressable>
          </>
        )}
      </ScrollView>

      <LoadingOverlay visible={busy !== null} message={busy ?? ''} />
    </SafeAreaView>
  );
}
