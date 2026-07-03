import { create } from 'zustand';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../services/supabase';
import { completeOAuthRedirect } from '../services/authOAuth';

const GATE_KEY = 'snapcal.authGatePassed';

export type AuthResult = { ok: boolean; message?: string };

interface AuthState {
  ready: boolean;
  configured: boolean;
  session: Session | null;
  user: User | null;
  /** User has cleared the first-launch login screen (signed in OR skipped). */
  gatePassed: boolean;

  init: () => Promise<void>;
  signInWithEmail: (email: string) => Promise<AuthResult>;
  signInWithApple: () => Promise<AuthResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  signOut: () => Promise<void>;
  skip: () => Promise<void>;
}

async function setGate(passed: boolean) {
  try {
    await AsyncStorage.setItem(GATE_KEY, passed ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  ready: false,
  configured: isSupabaseConfigured,
  session: null,
  user: null,
  gatePassed: false,

  init: async () => {
    let gatePassed = false;
    try {
      gatePassed = (await AsyncStorage.getItem(GATE_KEY)) === '1';
    } catch {
      /* ignore */
    }

    if (supabase) {
      const { data } = await supabase.auth.getSession();
      set({ session: data.session, user: data.session?.user ?? null });
      supabase.auth.onAuthStateChange((_event, session) => {
        set({ session, user: session?.user ?? null });
        if (session) setGate(true).then(() => set({ gatePassed: true }));
      });
    }

    set({ ready: true, gatePassed: gatePassed || !!get().session });
  },

  signInWithEmail: async (email) => {
    if (!supabase) return { ok: false, message: 'Cloud backup is not configured.' };
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true },
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Check your email for the magic link.' };
  },

  signInWithApple: async () => {
    if (!supabase) return { ok: false, message: 'Cloud backup is not configured.' };
    if (Platform.OS !== 'ios') {
      return { ok: false, message: 'Apple sign-in is available on iOS.' };
    }
    try {
      const Apple = await import('expo-apple-authentication');
      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        rawNonce,
      );
      const credential = await Apple.signInAsync({
        requestedScopes: [
          Apple.AppleAuthenticationScope.FULL_NAME,
          Apple.AppleAuthenticationScope.EMAIL,
        ],
        nonce: hashedNonce,
      });
      if (!credential.identityToken) {
        return { ok: false, message: 'No identity token returned.' };
      }
      const { error } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: credential.identityToken,
        nonce: rawNonce,
      });
      if (error) return { ok: false, message: error.message };
      return { ok: true };
    } catch (e: unknown) {
      const err = e as { code?: string; message?: string };
      if (err.code === 'ERR_REQUEST_CANCELED') {
        return { ok: false, message: 'Apple sign-in cancelled.' };
      }
      const msg = e instanceof Error ? e.message : 'Apple sign-in failed.';
      return { ok: false, message: msg };
    }
  },

  signInWithGoogle: async () => {
    if (!supabase) return { ok: false, message: 'Cloud backup is not configured.' };
    try {
      const WebBrowser = await import('expo-web-browser');
      const AuthSession = await import('expo-auth-session');
      WebBrowser.maybeCompleteAuthSession();
      const redirectTo = AuthSession.makeRedirectUri({ scheme: 'snapcal' });
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: Platform.OS !== 'web' },
      });
      if (error) return { ok: false, message: error.message };
      if (Platform.OS !== 'web' && data?.url) {
        const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        if (res.type === 'cancel' || res.type === 'dismiss') {
          return { ok: false, message: 'Google sign-in cancelled.' };
        }
        if (res.type === 'success' && res.url) {
          const parsed = await completeOAuthRedirect(supabase, res.url);
          if (!parsed.ok) return parsed;
        } else {
          return { ok: false, message: 'Google sign-in did not complete.' };
        }
      }
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        return {
          ok: false,
          message:
            'No session after sign-in. Add snapcal://** to Supabase redirect URLs and rebuild the app.',
        };
      }
      return { ok: true };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Google sign-in failed.';
      return { ok: false, message: msg };
    }
  },

  signOut: async () => {
    if (supabase) await supabase.auth.signOut();
    await setGate(false);
    set({ session: null, user: null, gatePassed: false });
  },

  skip: async () => {
    await setGate(true);
    set({ gatePassed: true });
  },
}));
