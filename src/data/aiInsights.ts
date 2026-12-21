import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { aiActive, AiInsights, AiLang, fetchAiInsights, InsightsPayload } from './ai';
import type { MemoryResult, SpeechResult } from './api';
import { GAMES } from './games';
import { dayKey, dayStreak, gameSkillScore, GameStats, PlayLogEntry } from './gameStats';
import { DICTS } from '../i18n';

/** Under `neurotrack:` so "Reset history" clears it along with the scores it was written from. */
const CACHE_KEY = 'neurotrack:ai:insights';

export type AiInsightsState = { data: AiInsights | null; loading: boolean };

function buildPayload(lang: AiLang, name: string | null, memory: MemoryResult[], speech: SpeechResult[], stats: GameStats, log: PlayLogEntry[]): InsightsPayload {
  const playDays = [...new Set(log.map((l) => l.d))].sort().slice(-60);
  const games: InsightsPayload['games'] = {};
  for (const [id, st] of Object.entries(stats)) {
    const g = GAMES.find((x) => x.id === id);
    games[id] = {
      title: String(DICTS.en[`game.${id}.title`] ?? g?.title ?? id),
      skill: g?.skill ?? 'other',
      plays: st.plays,
      best: st.best,
      recent: st.recent.slice(-8),
      skillScore: gameSkillScore(id, st),
    };
  }
  return {
    lang,
    ...(name ? { name } : {}),
    today: dayKey(),
    streak: dayStreak(playDays),
    playDays,
    memory: memory.slice(-30).map((m) => ({ date: m.date, score: m.score })),
    // Only AI-scored results: simulated ones would mislead the summary.
    speech: speech.filter((s) => s.source === 'ai').slice(-30).map((s) => ({ date: s.date, score: s.score, metrics: s.metrics })),
    games,
  };
}

/**
 * AI-written summary for the Insights screen. Cached on the phone and only re-requested
 * when there is new activity or the language changes, so opening the tab costs nothing.
 */
export function useAiInsights(opts: {
  enabled: boolean; lang: AiLang; name: string | null;
  memory: MemoryResult[]; speech: SpeechResult[]; stats: GameStats; log: PlayLogEntry[];
}): AiInsightsState {
  const { enabled, lang, name, memory, speech, stats, log } = opts;
  const [state, setState] = useState<AiInsightsState>({ data: null, loading: false });
  const plays = Object.values(stats).reduce((s, g) => s + g.plays, 0);
  const sig = `${lang}|${memory.length}|${speech.length}|${plays}|${dayKey()}`;

  const active = enabled && aiActive() && (memory.length > 0 || speech.length > 0 || plays > 0);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    (async () => {
      const cached = await AsyncStorage.getItem(CACHE_KEY).then((r) => (r ? JSON.parse(r) : null)).catch(() => null);
      if (cached?.sig === sig) {
        if (!cancelled) setState({ data: cached.data, loading: false });
        return;
      }
      // Show the previous summary while the new one is written.
      if (!cancelled) setState({ data: cached?.lang === lang ? cached.data : null, loading: true });
      try {
        const data = await fetchAiInsights(buildPayload(lang, name, memory, speech, stats, log));
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ sig, lang, data })).catch(() => {});
        if (!cancelled) setState({ data, loading: false });
      } catch {
        if (!cancelled) setState((s) => ({ ...s, loading: false }));
      }
    })();
    return () => { cancelled = true; };
    // `sig` captures every input change that should trigger a new summary.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, sig]);

  return active ? state : { data: null, loading: false };
}
