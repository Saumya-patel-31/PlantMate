import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS } from '@/constants/care';
import { areNotificationsEnabled, registerForPushNotifications } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';

export default function Profile() {
  const { user, profile, signOut, refreshProfile } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.display_name ?? '');
  const [saving, setSaving] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState<boolean | null>(null);

  // Read the current notification permission state once on mount.
  useEffect(() => {
    areNotificationsEnabled().then(setNotifEnabled);
  }, []);

  async function saveName() {
    if (!user) return;
    setSaving(true);
    try {
      await supabase.from('profiles').update({ display_name: name.trim() }).eq('id', user.id);
      await refreshProfile();
      setEditing(false);
    } catch (e: any) {
      Alert.alert('Could not save', e?.message ?? 'Try again.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleNotifications(value: boolean) {
    if (value) {
      const token = await registerForPushNotifications();
      const granted = await areNotificationsEnabled();
      setNotifEnabled(granted);
      if (granted && token && user) {
        await supabase.from('profiles').update({ expo_push_token: token }).eq('id', user.id);
      } else if (!granted) {
        Alert.alert(
          'Notifications are off',
          'Enable notifications for PlantMate in your device Settings to get care reminders.'
        );
      }
    } else {
      // We can't revoke OS permission from here; guide the user instead.
      Alert.alert('Turn off in Settings', 'Disable PlantMate notifications from your device Settings.');
    }
  }

  function confirmSignOut() {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  }

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={['top']}>
      <Text className="px-5 pb-2 pt-2 font-display-bold text-3xl text-forest">Profile</Text>
      <ScrollView contentContainerClassName="px-5 pb-12">
        {/* Avatar + identity */}
        <View className="items-center py-6">
          <View className="h-24 w-24 items-center justify-center rounded-full bg-sage/40">
            <Text className="text-4xl">
              {(profile?.display_name ?? user?.email ?? '🌿').slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <Text className="mt-3 font-display text-2xl text-bark">
            {profile?.display_name ?? 'Plant Parent'}
          </Text>
          <Text className="font-sans text-sm text-bark/50">{user?.email}</Text>
        </View>

        {/* Edit display name */}
        <Card>
          <Text className="mb-2 font-semibold text-sm uppercase tracking-wide text-leaf">
            Display name
          </Text>
          {editing ? (
            <View>
              <TextInput
                value={name}
                onChangeText={setName}
                className="rounded-2xl border border-sage/50 bg-cream px-4 py-3 font-sans text-base text-bark"
                placeholder="Your name"
                placeholderTextColor="#B5AFA6"
              />
              <View className="mt-3 flex-row gap-3">
                <Pressable
                  onPress={saveName}
                  disabled={saving}
                  className="flex-1 items-center rounded-xl bg-forest py-3 active:opacity-80">
                  <Text className="font-semibold text-white">{saving ? 'Saving…' : 'Save'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setName(profile?.display_name ?? '');
                    setEditing(false);
                  }}
                  className="flex-1 items-center rounded-xl bg-cream py-3 active:opacity-80">
                  <Text className="font-semibold text-bark/60">Cancel</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable className="flex-row items-center justify-between" onPress={() => setEditing(true)}>
              <Text className="font-sans text-base text-bark">
                {profile?.display_name ?? 'Add your name'}
              </Text>
              <Text className="font-medium text-sm text-forest">Edit</Text>
            </Pressable>
          )}
        </Card>

        {/* Notifications */}
        <Card>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="font-semibold text-base text-bark">Care reminders</Text>
              <Text className="font-sans text-xs text-bark/50">
                Push notifications when plants need attention.
              </Text>
            </View>
            <Switch
              value={!!notifEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ true: COLORS.leaf, false: '#DDD6CC' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Card>

        <Pressable
          onPress={confirmSignOut}
          className="mt-4 items-center rounded-2xl border border-critical/40 bg-white py-4 active:opacity-80">
          <Text className="font-semibold text-base text-critical">Sign Out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <View className="mb-3 rounded-3xl bg-white p-4 shadow-sm">{children}</View>;
}
