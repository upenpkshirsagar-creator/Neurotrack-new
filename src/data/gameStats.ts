import AsyncStorage from '@react-native-async-storage/async-storage';

export type GameStat = { plays: number; best: number; last: number; recent: number[]; lastPlayed: number; total: number };
export type GameStats = Record<string, GameStat>;
export type PlayLogEntry = { d: string; id: string; score: number };

const STATS_KEY = 'neurotrack:games:stats';
const DAYS_KEY = 'neurotrack:games:days';
const LOG_KEY = 'neurotrack:games:log';

/** Reference "very good" score per game, used to map raw scores to 0–100. */
export const GAME_REF: Record<string, number> = { pattern: 220, colorclash: 2400, numberorder: 1100, echo: 900, wordsearch: 1000, oddone: 1200, sentence: 1100, pairs: 1700 };

export function dayKey(d: Date = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const loadGameStats = () => readJSON<GameStats>(STATS_KEY, {});
export const loadPlayDays = () => readJSON<string[]>(DAYS_KEY, []);
export const loadPlayLog = () => readJSON<PlayLogEntry[]>(LOG_KEY, []);

export async function recordSession(id: string, score: number) {
  const stats = await loadGameStats();
  const prev = stats[id];
  const recent = [...(prev?.recent ?? []), score].slice(-8);
  stats[id] = {
    plays: (prev?.plays ?? 0) + 1,
    best: Math.max(prev?.best ?? 0, score),
    last: score,
    recent,
    lastPlayed: Date.now(),
    total: (prev?.total ?? (prev?.recent ?? []).reduce((a, b) => a + b, 0)) + score,
  };
  await AsyncStorage.setItem(STATS_KEY, JSON.stringify(stats));

  const today = dayKey();
  const log = await loadPlayLog();
  await AsyncStorage.setItem(LOG_KEY, JSON.stringify([...log, { d: today, id, score }].slice(-300)));

  const days = await loadPlayDays();
  if (!days.includes(today)) await AsyncStorage.setItem(DAYS_KEY, JSON.stringify([...days, today].slice(-60)));
  return stats;
}

/** Consecutive days played, ending today (or yesterday if today isn't played yet). */
export function dayStreak(days: string[], from: Date = new Date()) {
  const set = new Set(days);
  const d = new Date(from);
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(d))) {
    n += 1;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Longest run of consecutive played days ever. */
export function longestStreak(days: string[]) {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of sorted) {
    const [y, m, dd] = k.split('-').map(Number);
    const cur = new Date(y, m - 1, dd);
    run = prev && Math.round((cur.getTime() - prev.getTime()) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = cur;
  }
  return best;
}

/** Day keys for the current week, Monday first. */
export function weekDays(now: Date = new Date()) {
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return dayKey(d);
  });
}

/** 5–100 skill score from the average of the last 3 plays. */
export function gameSkillScore(id: string, stat?: GameStat) {
  if (!stat || !GAME_REF[id]) return null;
  const r = stat.recent.slice(-3);
  const avg = r.reduce((a, b) => a + b, 0) / r.length;
  return Math.max(5, Math.min(100, Math.round((avg / GAME_REF[id]) * 100)));
}

/** Keys that hold settings rather than history; everything else under `neurotrack:` is history. */
const KEEP = new Set(['neurotrack:lang', 'neurotrack:v1']);

/** Delete every game score, play log, streak day and last-session value. */
export async function clearGameHistory() {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith('neurotrack:') && !KEEP.has(k) && !k.startsWith('neurotrack:tut:')));
}
