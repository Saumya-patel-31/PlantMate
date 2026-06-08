import type { Session, User } from '@supabase/supabase-js';
import { create } from 'zustand';

import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types';

type AuthState = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  initializing: boolean;

  init: () => Promise<void>;
  /** Sign in with an existing email + password. */
  signIn: (email: string, password: string) => Promise<void>;
  /** Create a new account with email + password and ensure a profile row. */
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  /** Make sure a profiles row exists for the signed-in user (idempotent). */
  ensureProfile: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfile: (profile: Profile) => void;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  initializing: true,

  init: async () => {
    const { data } = await supabase.auth.getSession();
    set({ session: data.session, user: data.session?.user ?? null, initializing: false });
    if (data.session?.user) {
      await get().ensureProfile();
      await get().refreshProfile();
    }

    // Keep store in sync with auth changes (token refresh, sign out, etc.).
    supabase.auth.onAuthStateChange((_event, session) => {
      set({ session, user: session?.user ?? null });
      if (session?.user) {
        get()
          .ensureProfile()
          .then(() => get().refreshProfile());
      } else {
        set({ profile: null });
      }
    });
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  },

  signUp: async (email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;

    // Create the matching profiles row. If email confirmation is enabled there
    // is no session yet, but the user id exists so we can still seed the row.
    const userId = data.user?.id;
    if (userId) {
      await supabase.from('profiles').upsert({ id: userId, email }, { onConflict: 'id' });
    }

    // No session back from signUp => the project requires email confirmation.
    return { needsConfirmation: !data.session };
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null, profile: null });
  },

  ensureProfile: async () => {
    const user = get().user;
    if (!user) return;
    // ON CONFLICT DO NOTHING: create the row if missing, never clobber an
    // existing profile (e.g. the user's display_name).
    await supabase
      .from('profiles')
      .upsert({ id: user.id, email: user.email }, { onConflict: 'id', ignoreDuplicates: true });
  },

  refreshProfile: async () => {
    const userId = get().user?.id;
    if (!userId) return;
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) set({ profile: data as Profile });
  },

  setProfile: (profile) => set({ profile }),
}));
