import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthStore } from '@/stores/authStore';
import { Field } from './login';

export default function Signup() {
  const router = useRouter();
  const signUp = useAuthStore((s) => s.signUp);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    if (!email.trim()) {
      setError('Enter your email.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { needsConfirmation } = await signUp(email.trim(), password);
      if (needsConfirmation) {
        Alert.alert(
          'Confirm your email',
          'We sent you a confirmation link. Tap it, then sign in with your new password.',
          [{ text: 'OK', onPress: () => router.replace('/(auth)/login') }]
        );
      } else {
        router.replace('/(tabs)');
      }
    } catch (e: any) {
      setError(e?.message ?? 'Could not create account.');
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
          <Text className="text-center text-6xl">🌱</Text>
          <Text className="mt-3 text-center font-display-bold text-4xl text-forest">
            Create account
          </Text>
          <Text className="mt-1 text-center font-sans text-base text-bark/60">
            Set a password to start tracking your plants.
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
              placeholder="At least 6 characters"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              editable={!submitting}
            />
            <Field
              label="Confirm password"
              placeholder="Re-enter your password"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              autoComplete="new-password"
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
              {submitting ? 'Creating…' : 'Create Account'}
            </Text>
          </Pressable>

          <View className="mt-6 flex-row justify-center">
            <Text className="font-sans text-sm text-bark/60">Already have an account? </Text>
            <Link href="/(auth)/login" className="font-semibold text-sm text-forest">
              Sign in
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
