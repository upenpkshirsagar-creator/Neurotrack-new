import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type * as z from 'zod/v4';

// Reads ANTHROPIC_API_KEY from the environment. Never ship this key inside the app.
// Trimmed because a pasted key often picks up a trailing space or line break.
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY?.trim() || undefined });

export const MODEL = 'claude-opus-5-5';

export type Lang = 'en' | 'hi' | 'mr';
export const LANG_NAME: Record<Lang, string> = { en: 'English', hi: 'Hindi', mr: 'Marathi' };

/** Rules shared by every prompt: this is a wellness app, not a diagnostic tool. */
export const SAFETY_RULES = `NeuroTrack is a brain-training and wellness app. It is not a medical device.
- Never diagnose, name or hint at a medical condition (for example dementia, Alzheimer's, aphasia, stroke, depression), and never estimate risk.
- Describe performance and trends in plain, encouraging, non-alarming language. Scores move with sleep, mood, noise and practice; say so when a drop shows up.
- If the user describes worrying symptoms, or results drop sharply and stay low, gently suggest talking to a doctor, without implying what is wrong.
- Address the user directly as "you". Keep sentences short and easy for older adults to read.`;

export class AiError extends Error {
  readonly status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

/**
 * One structured Claude call: the reply is validated against `schema` and returned typed.
 * `fallbacks: 'default'` lets the API retry on Anthropic's recommended model if a safety
 * classifier declines, so a borderline-but-benign request still gets an answer.
 */
export async function askClaude<S extends z.ZodType>(opts: {
  system: string;
  user: string;
  schema: S;
  effort: 'low' | 'medium' | 'high';
}): Promise<z.infer<S>> {
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: opts.effort, format: betaZodOutputFormat(opts.schema) },
    system: `${opts.system}\n\n${SAFETY_RULES}`,
    messages: [{ role: 'user', content: opts.user }],
  });

  if (response.stop_reason === 'refusal') throw new AiError('The AI declined this request.');
  if (response.stop_reason === 'max_tokens') throw new AiError('The AI reply was cut off.');
  if (response.parsed_output == null) throw new AiError('The AI reply did not match the expected format.');
  return response.parsed_output;
}

export const clamp = (n: number, lo = 0, hi = 100) => Math.round(Math.max(lo, Math.min(hi, n)));
