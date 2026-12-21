import { serve } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono, type Context, type Next } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import Anthropic from '@anthropic-ai/sdk';
import * as z from 'zod/v4';
import { AiError, type Lang } from './claude.ts';
import { InsightsRequest, writeInsights } from './insights.ts';
import { analyzeSpeech, type AnswerInput } from './speech.ts';
import { transcribe } from './transcribe.ts';

const app = new Hono();

// Native apps don't send an Origin; this only matters for the web build.
app.use('/v1/*', cors({ origin: process.env.CORS_ORIGIN ?? '*', allowHeaders: ['content-type', 'x-app-token'] }));

/**
 * Optional shared token the app sends in `x-app-token`. It stops casual abuse of your
 * AI credits, but anything inside an APK can be extracted: once real sign-in exists,
 * check the user's session token here instead.
 */
async function requireApp(c: Context, next: Next) {
  const token = process.env.APP_CLIENT_TOKEN;
  if (token && c.req.header('x-app-token') !== token) return c.json({ error: 'unauthorized' }, 401);
  await next();
}

/** Small in-memory rate limit per client IP (use Redis or your host's limiter when running more than one instance). */
function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return async (c: Context, next: Next) => {
    const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() || getConnInfo(c).remote.address || 'unknown';
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) return c.json({ error: 'rate_limited' }, 429);
    hits.set(ip, [...recent, now]);
    await next();
  };
}

app.get('/health', (c) => c.json({ ok: true }));

const SpeechMeta = z.object({
  lang: z.enum(['en', 'hi', 'mr']).default('en'),
  answers: z.array(z.object({
    questionId: z.string().max(40),
    prompt: z.string().max(300),
    durationMs: z.number().int().min(0).max(5 * 60_000),
    file: z.string().max(40),
  })).min(1).max(6),
});

app.post(
  '/v1/speech/analyze',
  requireApp,
  rateLimit(10, 60 * 60_000),
  bodyLimit({ maxSize: 40 * 1024 * 1024, onError: (c) => c.json({ error: 'too_large' }, 413) }),
  async (c) => {
    const form = await c.req.formData();
    const meta = SpeechMeta.safeParse(JSON.parse(String(form.get('meta') ?? '{}')));
    if (!meta.success) return c.json({ error: 'bad_request' }, 400);
    const lang = meta.data.lang as Lang;

    const answers: AnswerInput[] = await Promise.all(meta.data.answers.map(async (a) => {
      const audio = form.get(a.file);
      const transcript = audio instanceof Blob && audio.size > 0
        ? await transcribe(audio, audio instanceof File && audio.name ? audio.name : `${a.questionId}.m4a`, lang)
        : { text: '', words: [] };
      return { questionId: a.questionId, prompt: a.prompt, durationMs: a.durationMs, transcript };
    }));

    return c.json(await analyzeSpeech(answers, lang));
  },
);

app.post('/v1/insights', requireApp, rateLimit(30, 60 * 60_000), bodyLimit({ maxSize: 200 * 1024 }), async (c) => {
  const body = InsightsRequest.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: 'bad_request' }, 400);
  return c.json(await writeInsights(body.data));
});

app.onError((err, c) => {
  if (err instanceof AiError) return c.json({ error: err.message }, err.status as 422 | 502 | 503);
  // Claude API errors (bad key, no credit, invalid request): pass the reason on so the
  // problem can be seen without server logs. These messages never contain the key.
  if (err instanceof Anthropic.APIError) {
    console.error(`${c.req.path}: Claude API ${err.status}: ${err.message}`);
    return c.json({ error: 'claude_api_error', status: err.status ?? null, message: err.message.slice(0, 300) }, 502);
  }
  // Client-side SDK errors, such as a missing key ("Could not resolve authentication method").
  if (err instanceof Anthropic.AnthropicError) {
    console.error(`${c.req.path}: Claude SDK: ${err.message}`);
    return c.json({ error: 'claude_setup_error', message: err.message.slice(0, 300) }, 502);
  }
  // Log the failure but never the request body: it can hold health-related data.
  console.error(`${c.req.method} ${c.req.path} failed:`, err instanceof Error ? err.message : err);
  return c.json({ error: 'server_error' }, 500);
});

export default app;

/** Startup check of the Claude key's shape, for the host's logs. Never prints the key. */
function describeKey(raw: string | undefined) {
  if (!raw) return 'ANTHROPIC_API_KEY is not set';
  const k = raw.trim();
  const kind = k.startsWith('sk-ant-api') ? 'API key' : k.startsWith('sk-ant-admin') ? 'ADMIN key (cannot call Claude, create a normal API key)'
    : k.startsWith('sk-ant-oat') ? 'claude.ai login token (not an API key)' : k.startsWith('sk-') ? 'NOT a Claude key (another provider?)' : 'unrecognised value';
  const extra = [raw !== k && 'has spaces or line breaks around it', /["']/.test(k) && 'contains quotes'].filter(Boolean);
  return `ANTHROPIC_API_KEY: ${kind}, ${k.length} characters${extra.length ? `, ${extra.join(', ')}` : ''}`;
}

if (import.meta.main) {
  console.log(describeKey(process.env.ANTHROPIC_API_KEY));
  if (process.env.ANTHROPIC_AUTH_TOKEN) console.log('Note: ANTHROPIC_AUTH_TOKEN is set; remove it, the server uses ANTHROPIC_API_KEY.');
  const port = Number(process.env.PORT ?? 8787);
  serve({ fetch: app.fetch, port }, () => console.log(`NeuroTrack AI server on http://localhost:${port}`));
}
