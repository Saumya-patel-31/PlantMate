import '../global.css';

import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import {
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { registerForPushNotifications } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
  });

  const init = useAuthStore((s) => s.init);
  const initializing = useAuthStore((s) => s.initializing);
  const session = useAuthStore((s) => s.session);

  // Boot the auth store once.
  useEffect(() => {
    init();
  }, [init]);

  // Hide splash once fonts + auth are ready.
  useEffect(() => {
    if (fontsLoaded && !initializing) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, initializing]);

  // Register for notifications + persist the push token after sign-in.
  useEffect(() => {
    if (!session?.user) return;
    (async () => {
      const token = await registerForPushNotifications();
      if (token) {
        await supabase
          .from('profiles')
          .update({ expo_push_token: token })
          .eq('id', session.user.id);
      }
    })();
  }, [session?.user?.id]);

  useProtectedRoute(initializing);

  if (!fontsLoaded || initializing) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F8F4EF' } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="plant/[id]" options={{ headerShown: false }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Redirects between the auth group and the app based on the session. */
function useProtectedRoute(initializing: boolean) {
  const session = useAuthStore((s) => s.session);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (initializing) return;
    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, segments, initializing, router]);
}
