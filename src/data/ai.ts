import { Platform } from 'react-native';
import { aiConsent } from './settings';

/**
 * Client for the NeuroTrack AI server (see server/README.md).
 * The app never talks to Claude or the speech-to-text service directly: their API keys
 * live on the server, because anything bundled into the app can be extracted from the APK.
 */
const BASE_URL = process.env.EXPO_PUBLIC_AI_API_URL?.replace(/\/+$/, '');
/** Not a secret (it ships in the app); it only keeps casual callers off the server. */
const APP_TOKEN = process.env.EXPO_PUBLIC_AI_APP_TOKEN;

/** True when this build points at an AI server. */
export const aiConfigured = !!BASE_URL;
/** True when AI features may run: server configured and the user said yes. */
export const aiActive = () => aiConfigured && aiConsent() === true;

export type AiLang = 'en' | 'hi' | 'mr';

export type SpeechAiResult = {
  metrics: Record<string, number>;
  score: number;
  wpm: number;
  feedback: { summary: string; strengths: string[]; suggestions: string[] };
  answers: { questionId: string; transcript: string; note: string }[];
};

export type AiInsights = { headline: string; summary: string; highlights: string[]; focus: string; tips: string[] };

/** The server heard too little speech to score (silence, or the mic was muted). */
export class NoSpeechError extends Error {}

async function call<T>(path: string, init: RequestInit, timeoutMs: number): Promise<T> {
  if (!BASE_URL) throw new Error('AI server not configured');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { ...(APP_TOKEN ? { 'x-app-token': APP_TOKEN } : {}), ...init.headers },
      signal: ctrl.signal,
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 422 && body?.error === 'no_speech') throw new NoSpeechError();
    if (!res.ok) throw new Error(body?.error ?? `AI server error ${res.status}`);
    return body as T;
  } finally {
    clearTimeout(timer);
  }
}

export type SpeechUpload = { questionId: string; prompt: string; durationMs: number; uri: string };

/** Upload the Talk Test recordings; the server transcribes them and Claude scores the language. */
export async function analyzeSpeechWithAi(answers: SpeechUpload[], lang: AiLang): Promise<SpeechAiResult> {
  const form = new FormData();
  const meta = { lang, answers: answers.map((a, i) => ({ questionId: a.questionId, prompt: a.prompt, durationMs: a.durationMs, file: `audio${i}` })) };
  form.append('meta', JSON.stringify(meta));
  for (let i = 0; i < answers.length; i++) {
    const { uri, questionId } = answers[i];
    const ext = uri.split('?')[0].match(/\.(\w{2,4})$/)?.[1] ?? (Platform.OS === 'web' ? 'webm' : 'm4a');
    const name = `${questionId}.${ext}`;
    if (Platform.OS === 'web') {
      form.append(`audio${i}`, await (await fetch(uri)).blob(), name);
    } else {
      // React Native's FormData uploads a local file from { uri, name, type }.
      form.append(`audio${i}`, { uri, name, type: ext === 'm4a' ? 'audio/mp4' : `audio/${ext}` } as unknown as Blob);
    }
  }
  return call<SpeechAiResult>('/v1/speech/analyze', { method: 'POST', body: form }, 120_000);
}

export type InsightsPayload = {
  lang: AiLang; name?: string; today: string; streak: number; playDays: string[];
  memory: { date: string; score: number }[];
  speech: { date: string; score: number; metrics: Record<string, number> }[];
  games: Record<string, { title: string; skill: string; plays: number; best: number; recent: number[]; skillScore: number | null }>;
};

/** Scores and dates only: no audio or transcripts leave the phone for insights. */
export function fetchAiInsights(payload: InsightsPayload): Promise<AiInsights> {
  return call<AiInsights>('/v1/insights', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  }, 60_000);
}
