import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadSettings } from '../data/settings';
import { computeInsights, Insights, MemoryResult, SpeechResult, User } from '../data/api';

type GuestUser = { id: string; name: string; provider: 'guest' };
type AppUser = User | GuestUser;

type State = { onboarded: boolean; user: AppUser | null; memoryResults: MemoryResult[]; speechResults: SpeechResult[] };

type Ctx = State & {
  ready: boolean;
  insights: Insights | null;
  completeOnboarding: () => void;
  signIn: (u: User) => void;
  continueAsGuest: (name?: string) => void;
  setName: (name: string) => void;
  addMemoryResult: (r: MemoryResult) => void;
  addSpeechResult: (r: SpeechResult) => void;
  resetHistory: () => void;
  signOut: () => void;
  resetAll: () => void;
};

const KEY = 'neurotrack:v1';
const INITIAL: State = { onboarded: false, user: null, memoryResults: [], speechResults: [] };
/** Old builds stored this placeholder for every guest; treat it as "no name". */
const LEGACY_PLACEHOLDER = 'Amit';

/** First name to greet the user with, or null when we don't know it. */
export function firstName(user: { name?: string; provider?: string } | null): string | null {
  const n = user?.name?.trim();
  if (!n || (user?.provider === 'guest' && n === LEGACY_PLACEHOLDER)) return null;
  return n.split(/\s+/)[0];
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(INITIAL);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(KEY), loadSettings()])
      .then(([raw]) => raw)
      .then((raw) => { if (raw) setState((s) => ({ ...s, ...JSON.parse(raw) })); })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const completeOnboarding = useCallback(() => setState((s) => ({ ...s, onboarded: true })), []);
  const signIn = useCallback((user: User) => setState((s) => ({ ...s, user, onboarded: true })), []);
  const continueAsGuest = useCallback((name?: string) => setState((s) => ({
    ...s, onboarded: true,
    user: s.user ? (name ? { ...s.user, name } : s.user) : { id: 'guest', name: name?.trim() ?? '', provider: 'guest' },
  })), []);
  const setName = useCallback((name: string) => setState((s) => (s.user ? { ...s, user: { ...s.user, name: name.trim() } } : s)), []);
  const addMemoryResult = useCallback((r: MemoryResult) => setState((s) => ({ ...s, memoryResults: [...s.memoryResults, r] })), []);
  const addSpeechResult = useCallback((r: SpeechResult) => setState((s) => ({ ...s, speechResults: [...s.speechResults, r] })), []);
  const signOut = useCallback(() => setState((s) => ({ ...s, user: null })), []);
  const resetAll = useCallback(() => setState(INITIAL), []);
  const resetHistory = useCallback(() => setState((s) => ({ ...s, memoryResults: [], speechResults: [] })), []);

  const insights = useMemo(() => computeInsights(state.memoryResults, state.speechResults), [state.memoryResults, state.speechResults]);

  const value = useMemo<Ctx>(() => ({
    ...state, ready, insights, completeOnboarding, signIn, continueAsGuest, setName,
    addMemoryResult, addSpeechResult, resetHistory, signOut, resetAll,
  }), [state, ready, insights, completeOnboarding, signIn, continueAsGuest, setName, addMemoryResult, addSpeechResult, resetHistory, signOut, resetAll]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp must be used inside AppProvider');
  return c;
}
