import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthStore } from '@/stores/authStore';

export default function Login() {
  const router = useRouter();
  const signIn = useAuthStore((s) => s.signIn);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
      router.replace('/(tabs)');
    } catch (e: any) {
      setError(e?.message ?? 'Could not sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1">
        <ScrollView contentContainerClassName="flex-grow justify-center px-7 py-10">
          <Text className="text-center text-6xl">🪴</Text>
          <Text className="mt-3 text-center font-display-bold text-4xl text-forest">PlantMate</Text>
          <Text className="mt-1 text-center font-sans text-base text-bark/60">
            Welcome back — let's check on your plants.
          </Text>

          <View className="mt-10">
            <Field
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              editable={!submitting}
            />
            <Field
              label="Password"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
              editable={!submitting}
            />
          </View>

          {error ? (
            <Text className="mt-2 text-center font-medium text-sm text-critical">{error}</Text>
          ) : null}

          <Pressable
            disabled={submitting}
            onPress={onSubmit}
            className={`mt-6 items-center rounded-2xl bg-forest py-4 ${submitting ? 'opacity-60' : 'active:opacity-80'}`}>
            <Text className="font-semibold text-base text-white">
              {submitting ? 'Signing in…' : 'Sign In'}
            </Text>
          </Pressable>

          <View className="mt-6 flex-row justify-center">
            <Text className="font-sans text-sm text-bark/60">New here? </Text>
            <Link href="/(auth)/signup" className="font-semibold text-sm text-forest">
              Create an account
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Shared labelled input used by both auth screens.
export function Field({
  label,
  ...inputProps
}: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 font-medium text-sm text-bark">{label}</Text>
      <TextInput
        className="rounded-2xl border border-sage/50 bg-white px-4 py-3.5 font-sans text-base text-bark"
        placeholderTextColor="#B5AFA6"
        {...inputProps}
      />
    </View>
  );
}
