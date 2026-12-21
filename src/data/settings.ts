import AsyncStorage from '@react-native-async-storage/async-storage';

/** Device-level preferences that games read synchronously (cached after the first load). */
const KEY = 'neurotrack:settings';
/** `aiConsent`: null until the user has been asked whether recordings may be sent for AI analysis. */
type Settings = { relaxed: boolean; aiConsent: boolean | null };
let cache: Settings = { relaxed: false, aiConsent: null };

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) cache = { ...cache, ...JSON.parse(raw) };
  } catch {}
  return cache;
}

export function isRelaxed() {
  return cache.relaxed;
}

export async function setRelaxed(relaxed: boolean) {
  cache = { ...cache, relaxed };
  await AsyncStorage.setItem(KEY, JSON.stringify(cache)).catch(() => {});
}

export function aiConsent() {
  return cache.aiConsent;
}

export async function setAiConsent(aiConsent: boolean) {
  cache = { ...cache, aiConsent };
  await AsyncStorage.setItem(KEY, JSON.stringify(cache)).catch(() => {});
}

/** Multiplier for per-round timers: relaxed mode doubles the time. */
export function timeScale() {
  return cache.relaxed ? 2 : 1;
}
