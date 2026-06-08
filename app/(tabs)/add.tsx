import DateTimePicker from '@react-native-community/datetimepicker';
import Slider from '@react-native-community/slider';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LoadingOverlay } from '@/components/LoadingOverlay';
import { PhotoPicker, type PickedPhoto } from '@/components/PhotoPicker';
import {
  COLORS,
  DEFAULTS,
  FERTILIZE_RANGE,
  LOADING_MESSAGES,
  WATERING_RANGE,
} from '@/constants/care';
import { formatDate } from '@/lib/dates';
import { identifyPlant } from '@/lib/plantId';
import { uploadPlantPhoto } from '@/lib/storage';
import { usePlants } from '@/hooks/usePlants';
import { useAuthStore } from '@/stores/authStore';
import type { PlantSuggestion } from '@/types';

type Step = 1 | 2 | 3;

export default function AddPlant() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id);
  const { addPlant } = usePlants();

  const [step, setStep] = useState<Step>(1);
  const [busy, setBusy] = useState<string | null>(null);

  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<PlantSuggestion[]>([]);

  // Editable plant fields (prefilled from the chosen suggestion).
  const [picked, setPicked] = useState<PlantSuggestion | null>(null);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [dateAcquired, setDateAcquired] = useState(new Date());
  const [showDate, setShowDate] = useState(false);
  const [watering, setWatering] = useState(DEFAULTS.watering_frequency_days);
  const [fertilize, setFertilize] = useState(DEFAULTS.fertilize_frequency_days);
  const [notes, setNotes] = useState('');

  function reset() {
    setStep(1);
    setPhoto(null);
    setPhotoUrl(null);
    setSuggestions([]);
    setPicked(null);
    setName('');
    setLocation('');
    setDateAcquired(new Date());
    setWatering(DEFAULTS.watering_frequency_days);
    setFertilize(DEFAULTS.fertilize_frequency_days);
    setNotes('');
  }

  async function onPhotoPicked(p: PickedPhoto) {
    setPhoto(p);
    if (!userId) {
      Alert.alert('Not signed in');
      return;
    }
    setBusy(LOADING_MESSAGES.identify);
    try {
      // Upload + identify together; keep the public URL for the plant record.
      const [url, results] = await Promise.all([
        uploadPlantPhoto(p.base64, userId),
        identifyPlant(p.base64),
      ]);
      setPhotoUrl(url);
      setSuggestions(results);
      setStep(2);
    } catch (e: any) {
      Alert.alert('Identification failed', e?.message ?? 'Please try another photo.');
    } finally {
      setBusy(null);
    }
  }

  function choose(s: PlantSuggestion) {
    setPicked(s);
    setName(s.common_name ?? s.scientific_name);
    setWatering(clamp(s.watering_frequency_days, WATERING_RANGE.min, WATERING_RANGE.max));
    setStep(3);
  }

  async function save() {
    if (!name.trim()) {
      Alert.alert('Nickname required', 'Give your plant a name.');
      return;
    }
    setBusy('Saving your plant…');
    try {
      const plant = await addPlant({
        name: name.trim(),
        scientific_name: picked?.scientific_name ?? null,
        common_name: picked?.common_name ?? null,
        family: picked?.family ?? null,
        photo_url: photoUrl,
        description: picked?.description ?? null,
        care_summary: picked?.care_summary ?? null,
        uses: picked?.uses ?? null,
        toxicity: picked?.toxicity ?? null,
        sunlight_needs: picked?.sunlight_needs ?? null,
        watering_frequency_days: watering,
        fertilize_frequency_days: fertilize,
        repot_frequency_days: DEFAULTS.repot_frequency_days,
        location: location.trim() || null,
        date_acquired: dateAcquired.toISOString().slice(0, 10),
        notes: notes.trim() || null,
      });
      const id = plant.id;
      reset();
      // push (not replace) so the plant detail stacks on top of the tabs and
      // its back button has somewhere to return to.
      router.push(`/plant/${id}`);
    } catch (e: any) {
      Alert.alert('Could not save', e?.message ?? 'Try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 pb-1 pt-2">
        <Text className="font-display-bold text-3xl text-forest">Add Plant</Text>
        {step > 1 ? (
          <Pressable onPress={reset}>
            <Text className="font-medium text-sm text-bark/50">Restart</Text>
          </Pressable>
        ) : null}
      </View>
      <ProgressDots step={step} />

      <ScrollView contentContainerClassName="px-5 pb-12 pt-2" keyboardShouldPersistTaps="handled">
        {step === 1 && (
          <View>
            <Text className="mb-3 font-sans text-base text-bark/70">
              Take or choose a clear photo of your plant and we'll identify it.
            </Text>
            <PhotoPicker
              value={photo}
              onPicked={onPhotoPicked}
              helper="A bright, in-focus photo works best."
            />
          </View>
        )}

        {step === 2 && (
          <View>
            <Text className="mb-3 font-sans text-base text-bark/70">
              We found a few matches — tap the one that looks right.
            </Text>
            {suggestions.length === 0 ? (
              <Text className="text-center text-bark/50">No matches. Try another photo.</Text>
            ) : (
              suggestions.map((s, i) => (
                <Pressable
                  key={i}
                  onPress={() => choose(s)}
                  className="mb-3 flex-row items-center rounded-2xl bg-white p-3 shadow-sm active:opacity-90">
                  {s.thumbnail ? (
                    <Image source={{ uri: s.thumbnail }} className="h-16 w-16 rounded-xl bg-cream" />
                  ) : (
                    <View className="h-16 w-16 items-center justify-center rounded-xl bg-sage/30">
                      <Text className="text-2xl">🌿</Text>
                    </View>
                  )}
                  <View className="ml-3 flex-1">
                    <Text className="font-display text-lg text-bark">
                      {s.common_name ?? s.scientific_name}
                    </Text>
                    <Text className="font-sans text-xs italic text-bark/50">
                      {s.scientific_name}
                    </Text>
                  </View>
                  <View className="rounded-full bg-sage/40 px-2.5 py-1">
                    <Text className="font-semibold text-xs text-forest">
                      {Math.round(s.probability * 100)}%
                    </Text>
                  </View>
                </Pressable>
              ))
            )}
            <Pressable onPress={() => setStep(1)} className="mt-2 items-center py-2">
              <Text className="font-medium text-sm text-bark/50">← Use a different photo</Text>
            </Pressable>
          </View>
        )}

        {step === 3 && (
          <View>
            {photo ? (
              <Image source={{ uri: photo.uri }} className="mb-4 h-44 w-full rounded-3xl bg-cream" />
            ) : null}

            <Labeled label="Nickname *">
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Fern Bueller"
                placeholderTextColor="#B5AFA6"
                className="rounded-2xl border border-sage/50 bg-white px-4 py-3.5 font-sans text-base text-bark"
              />
            </Labeled>

            <Labeled label="Location">
              <TextInput
                value={location}
                onChangeText={setLocation}
                placeholder="e.g. living room windowsill"
                placeholderTextColor="#B5AFA6"
                className="rounded-2xl border border-sage/50 bg-white px-4 py-3.5 font-sans text-base text-bark"
              />
            </Labeled>

            <Labeled label="Date acquired">
              <Pressable
                onPress={() => setShowDate(true)}
                className="rounded-2xl border border-sage/50 bg-white px-4 py-3.5">
                <Text className="font-sans text-base text-bark">{formatDate(dateAcquired.toISOString())}</Text>
              </Pressable>
              {showDate ? (
                <DateTimePicker
                  value={dateAcquired}
                  mode="date"
                  maximumDate={new Date()}
                  onChange={(_, d) => {
                    setShowDate(Platform.OS === 'ios');
                    if (d) setDateAcquired(d);
                  }}
                />
              ) : null}
            </Labeled>

            <SliderRow
              label="Watering frequency"
              value={watering}
              min={WATERING_RANGE.min}
              max={WATERING_RANGE.max}
              onChange={setWatering}
              suffix="days"
            />
            <SliderRow
              label="Fertilize frequency"
              value={fertilize}
              min={FERTILIZE_RANGE.min}
              max={FERTILIZE_RANGE.max}
              onChange={setFertilize}
              suffix="days"
            />

            <Labeled label="Notes">
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Anything to remember about this plant…"
                placeholderTextColor="#B5AFA6"
                multiline
                className="h-24 rounded-2xl border border-sage/50 bg-white px-4 py-3 font-sans text-base text-bark"
                textAlignVertical="top"
              />
            </Labeled>

            <Pressable
              onPress={save}
              className="mt-4 items-center rounded-2xl bg-forest py-4 active:opacity-80">
              <Text className="font-semibold text-base text-white">Save Plant</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <LoadingOverlay visible={busy !== null} message={busy ?? ''} />
    </SafeAreaView>
  );
}

function ProgressDots({ step }: { step: Step }) {
  return (
    <View className="flex-row items-center px-5 pb-1">
      {[1, 2, 3].map((s) => (
        <View key={s} className="flex-row items-center">
          <View
            className="h-2.5 rounded-full"
            style={{
              width: s === step ? 26 : 10,
              backgroundColor: s <= step ? COLORS.forest : '#DDD6CC',
            }}
          />
          {s < 3 ? <View className="mx-1 h-[2px] w-4 bg-transparent" /> : null}
        </View>
      ))}
      <Text className="ml-3 font-medium text-xs text-bark/50">Step {step} of 3</Text>
    </View>
  );
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 font-medium text-sm text-bark">{label}</Text>
      {children}
    </View>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  suffix: string;
}) {
  return (
    <View className="mb-4">
      <View className="mb-1 flex-row items-center justify-between">
        <Text className="font-medium text-sm text-bark">{label}</Text>
        <Text className="font-semibold text-sm text-forest">
          every {value} {suffix}
        </Text>
      </View>
      <Slider
        minimumValue={min}
        maximumValue={max}
        step={1}
        value={value}
        onValueChange={(v) => onChange(Math.round(v))}
        minimumTrackTintColor={COLORS.forest}
        maximumTrackTintColor="#DDD6CC"
        thumbTintColor={COLORS.leaf}
      />
    </View>
  );
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
