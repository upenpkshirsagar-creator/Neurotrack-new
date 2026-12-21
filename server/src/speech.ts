import * as z from 'zod/v4';
import { AiError, askClaude, clamp, LANG_NAME, type Lang } from './claude.ts';
import type { Transcript, Word } from './transcribe.ts';

/** The five metric names the app shows (keep in sync with SPEECH_METRICS in src/data/mockData.ts). */
export const METRICS = { clarity: 'Speech clarity', speed: 'Speaking speed', vocabulary: 'Vocabulary', pauses: 'Pauses', fluency: 'Fluency' } as const;

export type AnswerInput = { questionId: string; prompt: string; durationMs: number; transcript: Transcript };

export type Timing = { words: number; speakingSec: number; wpm: number; longPauses: number; longestPauseSec: number; meanConfidence: number | null };

const LONG_PAUSE_SEC = 2;

/** Objective timing measures from word timestamps. */
export function timing(words: Word[]): Timing {
  if (words.length === 0) return { words: 0, speakingSec: 0, wpm: 0, longPauses: 0, longestPauseSec: 0, meanConfidence: null };
  const speakingSec = Math.max(0.1, words[words.length - 1].end - words[0].start);
  let longPauses = 0;
  let longestPauseSec = 0;
  for (let i = 1; i < words.length; i++) {
    const gap = words[i].start - words[i - 1].end;
    if (gap >= LONG_PAUSE_SEC) longPauses += 1;
    longestPauseSec = Math.max(longestPauseSec, gap);
  }
  const probs = words.filter((w) => typeof w.logprob === 'number').map((w) => Math.exp(w.logprob as number));
  return {
    words: words.length,
    speakingSec: Math.round(speakingSec * 10) / 10,
    wpm: Math.round(words.length / (speakingSec / 60)),
    longPauses,
    longestPauseSec: Math.round(longestPauseSec * 10) / 10,
    meanConfidence: probs.length ? probs.reduce((a, b) => a + b, 0) / probs.length : null,
  };
}

/**
 * 0–100 scores for the measurable metrics. These are simple, transparent heuristics for
 * tracking a person's own trend over time, not clinically validated norms.
 */
export function timingScores(t: Timing[]) {
  const words = t.reduce((s, x) => s + x.words, 0);
  const secs = t.reduce((s, x) => s + x.speakingSec, 0);
  const wpm = secs > 0 ? words / (secs / 60) : 0;
  // Conversational speech sits around 110–170 words a minute; score falls off either side.
  const speed = wpm >= 110 && wpm <= 170 ? 100 : wpm < 110 ? 100 - (110 - wpm) * 1.2 : 100 - (wpm - 170) * 1;
  const longPausesPerMin = secs > 0 ? t.reduce((s, x) => s + x.longPauses, 0) / (secs / 60) : 0;
  const pauses = 100 - longPausesPerMin * 12;
  const conf = t.map((x) => x.meanConfidence).filter((c): c is number => c != null);
  // How sure the recogniser was of each word: a proxy for how clearly words were spoken.
  const clarity = conf.length ? 40 + ((conf.reduce((a, b) => a + b, 0) / conf.length - 0.5) / 0.45) * 60 : null;
  return { speed: clamp(speed, 20), pauses: clamp(pauses, 20), clarity: clarity == null ? null : clamp(clarity, 20), wpm: Math.round(wpm) };
}

const ClaudeSpeech = z.object({
  vocabulary: z.number().describe('0-100: range and precision of words, relative to an everyday adult speaker'),
  fluency: z.number().describe('0-100: smooth, connected, on-topic speech; few restarts, fillers or word-finding struggles'),
  clarity: z.number().describe('0-100: how clear and well-organised the answers are to follow'),
  summary: z.string().describe('2-3 short sentences summarising how the user spoke today'),
  strengths: z.array(z.string()).describe('1-3 specific things the user did well, quoting their words where helpful'),
  suggestions: z.array(z.string()).describe('1-3 friendly, practical things to practise'),
  answers: z.array(z.object({ questionId: z.string(), note: z.string().describe('one sentence about this answer') })),
});

export type SpeechAnalysis = {
  metrics: Record<string, number>;
  score: number;
  wpm: number;
  feedback: { summary: string; strengths: string[]; suggestions: string[] };
  answers: { questionId: string; transcript: string; note: string }[];
};

const SYSTEM = `You assess short recorded answers from NeuroTrack's Talk Test, a speech and language exercise.
You receive each question, an automatic transcript of the answer (it can contain recognition errors; don't penalise likely mis-hearings), and timing measured from the audio.
For a naming question such as "Name as many animals as you can", judge how many distinct valid items were named and whether the user kept going.
Score relative to a typical healthy adult speaking casually. Be fair and specific: praise real strengths, and keep suggestions practical.`;

export async function analyzeSpeech(answers: AnswerInput[], lang: Lang): Promise<SpeechAnalysis> {
  const times = answers.map((a) => timing(a.transcript.words));
  if (times.reduce((s, t) => s + t.words, 0) < 8) throw new AiError('no_speech', 422);

  const user = [
    `Write every text field in ${LANG_NAME[lang]}.`,
    '',
    ...answers.map((a, i) => {
      const t = times[i];
      return [
        `<answer questionId="${a.questionId}">`,
        `Question: ${a.prompt.replace(/\s+/g, ' ')}`,
        `Recorded: ${Math.round(a.durationMs / 1000)}s; speaking ${t.speakingSec}s; ${t.words} words; ${t.wpm} words/min; ${t.longPauses} pauses over ${LONG_PAUSE_SEC}s (longest ${t.longestPauseSec}s)`,
        `Transcript: ${a.transcript.text || '(no speech detected)'}`,
        '</answer>',
      ].join('\n');
    }),
  ].join('\n');

  const ai = await askClaude({ system: SYSTEM, user, schema: ClaudeSpeech, effort: 'medium' });
  const ts = timingScores(times);
  const metrics = {
    [METRICS.clarity]: ts.clarity == null ? clamp(ai.clarity) : clamp((ts.clarity + ai.clarity) / 2),
    [METRICS.speed]: ts.speed,
    [METRICS.vocabulary]: clamp(ai.vocabulary),
    [METRICS.pauses]: ts.pauses,
    [METRICS.fluency]: clamp(ai.fluency),
  };
  const vals = Object.values(metrics);
  const notes = new Map(ai.answers.map((a) => [a.questionId, a.note]));
  return {
    metrics,
    score: Math.round(vals.reduce((s, v) => s + v, 0) / vals.length),
    wpm: ts.wpm,
    feedback: { summary: ai.summary, strengths: ai.strengths.slice(0, 3), suggestions: ai.suggestions.slice(0, 3) },
    answers: answers.map((a) => ({ questionId: a.questionId, transcript: a.transcript.text, note: notes.get(a.questionId) ?? '' })),
  };
}
