import DateTimePicker from '@react-native-community/datetimepicker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LoadingOverlay } from '@/components/LoadingOverlay';
import { PhotoPicker, type PickedPhoto } from '@/components/PhotoPicker';
import { CARE_ACTIONS } from '@/constants/care';
import { formatDateTime } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { uploadPlantPhoto } from '@/lib/storage';
import { useCareLogs } from '@/hooks/useCareLogs';
import { useAuthStore } from '@/stores/authStore';
import { usePlantStore } from '@/stores/plantStore';
import type { CareAction, Plant } from '@/types';

export default function CareLogScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id);
  const storePlant = usePlantStore((s) => (id ? s.getById(id) : undefined));
  const { logCare } = useCareLogs(id);

  const [plant, setPlant] = useState<Plant | undefined>(storePlant);
  const [action, setAction] = useState<CareAction>('watered');
  const [when, setWhen] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!storePlant && id) {
      supabase.from('plants').select('*').eq('id', id).single().then(({ data }) => {
        if (data) setPlant(data as Plant);
      });
    } else {
      setPlant(storePlant);
    }
  }, [id, storePlant]);

  async function save() {
    if (!plant) return;
    setBusy(true);
    try {
      let photo_url: string | null = null;
      if (photo && userId) photo_url = await uploadPlantPhoto(photo.base64, userId);
      await logCare({ plant, action, notes: notes.trim() || null, photo_url, loggedAt: when });
      router.back();
    } catch (e: any) {
      Alert.alert('Could not save', e?.message ?? 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={['top']}>
      <View className="flex-row items-center px-4 py-2">
        <Pressable onPress={() => router.back()} className="h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
          <Text className="text-lg">←</Text>
        </Pressable>
        <Text className="ml-3 font-display-bold text-2xl text-forest">Log Care</Text>
      </View>

      <ScrollView contentContainerClassName="px-5 pb-12 pt-2" keyboardShouldPersistTaps="handled">
        <Text className="mb-2 font-medium text-sm text-bark">Action</Text>
        <View className="mb-5 flex-row flex-wrap">
          {CARE_ACTIONS.map((a) => (
            <Pressable
              key={a.action}
              onPress={() => setAction(a.action)}
              className={`mb-2 mr-2 flex-row items-center rounded-full px-4 py-2 ${action === a.action ? 'bg-forest' : 'bg-white'}`}>
              <Text className="mr-1.5">{a.icon}</Text>
              <Text className={`font-medium text-sm ${action === a.action ? 'text-white' : 'text-bark/70'}`}>
                {a.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text className="mb-2 font-medium text-sm text-bark">When</Text>
        <Pressable
          onPress={() => setShowPicker(true)}
          className="mb-5 rounded-2xl border border-sage/50 bg-white px-4 py-3.5">
          <Text className="font-sans text-base text-bark">{formatDateTime(when.toISOString())}</Text>
        </Pressable>
        {showPicker ? (
          <DateTimePicker
            value={when}
            mode="datetime"
            maximumDate={new Date()}
            onChange={(_, d) => {
              setShowPicker(Platform.OS === 'ios');
              if (d) setWhen(d);
            }}
          />
        ) : null}

        <Text className="mb-2 font-medium text-sm text-bark">Notes</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional notes…"
          placeholderTextColor="#B5AFA6"
          multiline
          className="mb-5 h-24 rounded-2xl border border-sage/50 bg-white px-4 py-3 font-sans text-base text-bark"
          textAlignVertical="top"
        />

        <Text className="mb-2 font-medium text-sm text-bark">Photo (optional)</Text>
        <PhotoPicker value={photo} onPicked={setPhoto} helper="Attach a photo of this care moment." />

        <Pressable
          onPress={save}
          className="mt-6 items-center rounded-2xl bg-forest py-4 active:opacity-80">
          <Text className="font-semibold text-base text-white">Save</Text>
        </Pressable>
      </ScrollView>

      <LoadingOverlay visible={busy} message="Saving…" />
    </SafeAreaView>
  );
}
