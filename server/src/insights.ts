import * as z from 'zod/v4';
import { askClaude, LANG_NAME, type Lang } from './claude.ts';

/** What the app sends: scores and dates only, never audio or transcripts. */
export const InsightsRequest = z.object({
  lang: z.enum(['en', 'hi', 'mr']).default('en'),
  name: z.string().max(40).optional(),
  today: z.string().max(10),
  streak: z.number().int().min(0).max(10000),
  playDays: z.array(z.string().max(10)).max(60),
  memory: z.array(z.object({ date: z.string().max(30), score: z.number() })).max(30),
  speech: z.array(z.object({ date: z.string().max(30), score: z.number(), metrics: z.record(z.string().max(40), z.number()) })).max(30),
  games: z.record(z.string().max(30), z.object({
    title: z.string().max(60),
    skill: z.string().max(30),
    plays: z.number(),
    best: z.number(),
    recent: z.array(z.number()).max(8),
    skillScore: z.number().nullable(),
  })),
});
export type InsightsInput = z.infer<typeof InsightsRequest>;

const InsightsReply = z.object({
  headline: z.string().describe('A short, warm headline, at most 8 words'),
  summary: z.string().describe('2-3 sentences on how the user is doing, naming concrete numbers and trends from the data'),
  highlights: z.array(z.string()).describe('1-3 specific positive changes or achievements, each one sentence'),
  focus: z.string().describe('One sentence: the single area or game to practise next, and why'),
  tips: z.array(z.string()).describe('3 short everyday brain-health tips (sleep, exercise, social contact, learning) tailored to the data'),
});
export type InsightsReplyT = z.infer<typeof InsightsReply>;

const SYSTEM = `You write the personal "Your Insights" summary in NeuroTrack, a brain-training app.
You receive the user's recent test results, brain-game scores and activity days as JSON.
Ground every statement in the data: compare recent scores with earlier ones, mention streaks, and point out games not played lately.
Game "recent" arrays are raw scores, oldest first; "skillScore" is 0-100. With little data, say what playing more often will unlock instead of guessing at trends.`;

export async function writeInsights(input: InsightsInput): Promise<InsightsReplyT> {
  const { lang, ...data } = input;
  const user = `Write every text field in ${LANG_NAME[lang as Lang]}.\n\n<data>\n${JSON.stringify(data)}\n</data>`;
  const r = await askClaude({ system: SYSTEM, user, schema: InsightsReply, effort: 'low' });
  return { ...r, highlights: r.highlights.slice(0, 3), tips: r.tips.slice(0, 3) };
}
