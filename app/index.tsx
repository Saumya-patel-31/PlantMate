import { Redirect } from 'expo-router';

import { useAuthStore } from '@/stores/authStore';

// Entry point: bounce to the app or the auth flow. The root layout's guard
// also handles this, but this avoids a flash of an empty screen at "/".
export default function Index() {
  const session = useAuthStore((s) => s.session);
  return <Redirect href={session ? '/(tabs)' : '/(auth)/login'} />;
}
