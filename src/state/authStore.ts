import { create } from 'zustand';
import { supabase } from '../lib/supabaseClient';

type AuthState = {
  user: import('@supabase/supabase-js').User | null;
  loaded: boolean;
  loadSession: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, name: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loaded: false,
  async loadSession() {
    const { data } = await supabase.auth.getUser();
    set({ user: data.user ?? null, loaded: true });
  },
  async signIn(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return error.message;
    await get().loadSession();
    return null;
  },
  async signUp(email, password, name) {
    const { error, data } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } }
    });
    if (error) return error.message;
    if (!data.user) return 'Unable to sign up';
    await get().loadSession();
    return null;
  },
  async signOut() {
    await supabase.auth.signOut();
    set({ user: null });
  }
}));


