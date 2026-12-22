import { AiError, type Lang } from './claude.ts';

/** One spoken word with its timing in seconds and the recogniser's log-probability. */
export type Word = { text: string; start: number; end: number; logprob?: number };
export type Transcript = { text: string; words: Word[] };

type ScribeItem = { text: string; type: 'word' | 'spacing' | 'audio_event'; start: number | null; end: number | null; logprob?: number };

/**
 * Speech-to-text with word timestamps (ElevenLabs Scribe).
 * Claude reads text, not audio, so recordings are transcribed first. The timestamps are
 * what let us measure speaking speed and pauses objectively instead of guessing.
 */
export async function transcribe(audio: Blob, filename: string, lang: Lang): Promise<Transcript> {
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  if (!key) throw new AiError('Speech-to-text is not configured on the server (ELEVENLABS_API_KEY).', 503);

  const form = new FormData();
  form.append('model_id', process.env.STT_MODEL ?? 'scribe_v2');
  form.append('language_code', lang);
  form.append('timestamps_granularity', 'word');
  form.append('tag_audio_events', 'false');
  form.append('file', audio, filename);

  const res = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
    method: 'POST',
    headers: { 'xi-api-key': key },
    body: form,
  });
  if (!res.ok) {
    // ElevenLabs explains failures (bad key, missing speech_to_text permission, no credits) in `detail`.
    const detail = await res.json().then((b) => b?.detail?.message ?? b?.detail?.status ?? JSON.stringify(b?.detail ?? '')).catch(() => '');
    throw new AiError(`Speech-to-text failed (${res.status})${detail ? `: ${String(detail).slice(0, 200)}` : '.'}`);
  }

  const data = (await res.json()) as { text?: string; words?: ScribeItem[] };
  const words = (data.words ?? [])
    .filter((w) => w.type === 'word' && w.start != null && w.end != null)
    .map((w) => ({ text: w.text, start: w.start as number, end: w.end as number, logprob: w.logprob }));
  return { text: (data.text ?? '').trim(), words };
}
