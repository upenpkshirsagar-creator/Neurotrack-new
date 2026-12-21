import { MEMORY_CONFIG, MEMORY_POOL, MemoryItem, SEED_DOMAIN_SCORES, SEED_HISTORY, SPEECH_METRICS, SPEECH_QUESTIONS } from './mockData';
import { aiActive, AiLang, analyzeSpeechWithAi, NoSpeechError, SpeechAiResult } from './ai';

/** Mock API layer. Swap these for real network calls later. */

export type User = { id: string; name: string; phone?: string; provider: 'phone' | 'google' };

export type MemoryResult = {
  id: string; date: string; shown: MemoryItem[]; options: MemoryItem[]; selected: string[];
  correct: number; incorrect: number; total: number; seconds: number; score: number;
};

export type SpeechAnswer = { questionId: string; durationMs: number; uri?: string | null };

export type SpeechResult = {
  id: string; date: string; answers: SpeechAnswer[]; metrics: Record<string, number>; score: number;
  /** 'ai' when scored by the AI server; missing on older saved results, which were simulated. */
  source?: 'ai' | 'simulated';
  /** True when AI scoring was on but the server couldn't be reached, so this result is an estimate. */
  aiError?: boolean;
  ai?: Pick<SpeechAiResult, 'feedback' | 'answers' | 'wpm'>;
};

export type Domain = { key: string; label: string; score: number; color: string; icon: string; tintSoft: string };

export type Insights = {
  overall: number; betterThan: number; domains: Domain[];
  history: { week: number[]; month: number[]; quarter: number[] };
};

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function sendOtp(phone: string) {
  await delay(600);
  if (!/^\d{10}$/.test(phone)) throw new Error('Enter a valid 10-digit phone number');
  return { ok: true };
}

export async function verifyOtp(phone: string, code: string): Promise<User> {
  await delay(700);
  if (!/^\d{4}$/.test(code)) throw new Error('Enter the 4-digit code');
  return { id: `u_${phone}`, name: 'Amit', phone, provider: 'phone' };
}

export async function signInWithGoogle(): Promise<User> {
  await delay(800);
  return { id: 'u_google', name: 'Amit', provider: 'google' };
}

export async function createMemorySession() {
  await delay(150);
  const pool = shuffle(MEMORY_POOL);
  const shown = pool.slice(0, MEMORY_CONFIG.itemsToMemorize);
  const distractors = pool.slice(MEMORY_CONFIG.itemsToMemorize, MEMORY_CONFIG.itemsToMemorize + MEMORY_CONFIG.distractors);
  return { shown, options: shuffle([...shown, ...distractors]) };
}

export async function submitMemoryAnswers(
  shown: MemoryItem[], options: MemoryItem[], selected: string[], seconds: number,
): Promise<MemoryResult> {
  await delay(400);
  const ids = shown.map((s) => s.id);
  const correct = selected.filter((id) => ids.includes(id)).length;
  const incorrect = selected.length - correct;
  const total = shown.length;
  const score = Math.max(0, Math.round(((correct - incorrect * 0.5) / total) * 100));
  return {
    id: `m_${Date.now()}`, date: new Date().toISOString(), shown, options, selected,
    correct, incorrect, total, seconds, score,
  };
}

export async function analyzeSpeech(answers: SpeechAnswer[], lang: AiLang = 'en'): Promise<SpeechResult> {
  const base = { id: `s_${Date.now()}`, date: new Date().toISOString(), answers };
  const recorded = answers.filter((a): a is SpeechAnswer & { uri: string } => !!a.uri);
  let aiError = false;
  if (aiActive() && recorded.length > 0) {
    try {
      const prompt = (id: string) => SPEECH_QUESTIONS.find((q) => q.id === id)?.prompt ?? id;
      const r = await analyzeSpeechWithAi(recorded.map((a) => ({ ...a, prompt: prompt(a.questionId) })), lang);
      return { ...base, metrics: r.metrics, score: r.score, source: 'ai', ai: { feedback: r.feedback, answers: r.answers, wpm: r.wpm } };
    } catch (e) {
      if (e instanceof NoSpeechError) throw e;
      aiError = true; // network or server problem: fall back to the on-device estimate below
    }
  }
  return { ...base, ...simulateSpeech(answers), source: 'simulated', aiError };
}

/** Rough on-device estimate from answer length only, used without the AI server. */
function simulateSpeech(answers: SpeechAnswer[]) {
  const avgSec = answers.reduce((s, a) => s + a.durationMs, 0) / Math.max(1, answers.length) / 1000;
  const base = Math.min(95, 50 + avgSec * 1.2);
  const metrics: Record<string, number> = {};
  SPEECH_METRICS.forEach((m, i) => {
    metrics[m] = Math.round(Math.max(30, Math.min(98, base + ((i * 37) % 11) - 5)));
  });
  const vals = Object.values(metrics);
  return { metrics, score: Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) };
}

export function computeInsights(memory: MemoryResult[], speech: SpeechResult[]): Insights | null {
  if (memory.length === 0 && speech.length === 0) return null;
  const mem = memory.length ? memory[memory.length - 1].score : 82;
  const lang = speech.length ? speech[speech.length - 1].score : SEED_DOMAIN_SCORES.language;
  const domains: Domain[] = [
    { key: 'memory', label: 'Memory', score: mem, color: '#9B7BF3', icon: 'grid-outline', tintSoft: '#F1ECFE' },
    { key: 'attention', label: 'Attention', score: SEED_DOMAIN_SCORES.attention, color: '#12B76A', icon: 'alert-circle-outline', tintSoft: '#E7F8EF' },
    { key: 'reaction', label: 'Reaction', score: SEED_DOMAIN_SCORES.reaction, color: '#F79009', icon: 'timer-outline', tintSoft: '#FFF3E2' },
    { key: 'language', label: 'Language', score: lang, color: '#1F6BFF', icon: 'chatbubble-ellipses-outline', tintSoft: '#E8F0FF' },
  ];
  const overall = Math.round(domains.reduce((s, d) => s + d.score, 0) / domains.length);
  const betterThan = Math.max(5, Math.min(95, Math.round(overall * 0.9 - 2)));
  return {
    overall, betterThan, domains,
    history: {
      week: [...SEED_HISTORY.week.slice(0, -1), overall],
      month: [...SEED_HISTORY.month.slice(0, -1), overall],
      quarter: [...SEED_HISTORY.quarter.slice(0, -1), overall],
    },
  };
}

export function rate(score: number) {
  if (score >= 85) return 'Excellent';
  if (score >= 65) return 'Good';
  if (score >= 45) return 'Average';
  return 'Needs work';
}
