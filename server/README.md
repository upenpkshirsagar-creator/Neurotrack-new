# NeuroTrack AI server

A small backend that adds two AI features to the NeuroTrack app. It holds the API keys,
so they never ship inside the APK.

| Endpoint | Used by | What it does |
|---|---|---|
| `POST /v1/speech/analyze` | Talk Test | Transcribes each recorded answer, measures speaking speed and pauses from the word timings, and asks Claude to score vocabulary, fluency and clarity and to write feedback |
| `POST /v1/insights` | Insights tab | Asks Claude for a short summary of progress, one thing to focus on next, and tips, based on the user's scores |
| `GET /health` | You | Liveness check |

All text comes back in the user's app language (English, Hindi or Marathi).

## How the Talk Test is scored

| Metric | Source |
|---|---|
| Speaking speed | Words per minute from word timestamps (110 to 170 wpm scores 100) |
| Pauses | Pauses longer than 2 s per minute of speech |
| Speech clarity | The speech-to-text confidence for each word, averaged with Claude's judgement of how clear the answers are |
| Vocabulary, Fluency | Claude, reading the transcripts |

These are transparent heuristics for following a person's own trend over time. They are not
clinically validated, and the prompts tell Claude never to suggest a diagnosis.

## Privacy

- Audio is processed in memory and is not stored by this server. It is sent to the
  speech-to-text provider, whose own retention policy applies.
- Insights requests contain only scores and dates: no audio and no transcripts.
- Request bodies are never logged.
- The app asks for consent before anything is sent, and users can turn it off in Profile.
- Update the app's privacy policy and store listing ("Data safety" on Google Play) before
  you release this, because the app used to keep everything on the phone.

## Run locally

Requires Node 22.18 or later. Node runs the TypeScript directly, so there's no build step.

```bash
cd server
npm install
cp .env.example .env   # then fill in the keys
npm run dev            # http://localhost:8787
```

Then, in the app's root folder:

```bash
cp .env.example .env.local   # set EXPO_PUBLIC_AI_API_URL and EXPO_PUBLIC_AI_APP_TOKEN
npx expo start
```

On a real phone, `localhost` is the phone itself: use your computer's LAN IP, or deploy first.

## Deploy

The server is a standard Node HTTP server that listens on `PORT`. It runs on Render,
Railway, Fly.io, Google Cloud Run and similar hosts: set the start command to `npm start`
and add the variables from `.env.example` as secrets. Then point `EXPO_PUBLIC_AI_API_URL`
at its https URL and build the app with EAS. Use `eas env:create` or `eas.json` `env` to
set the variable for builds.

## Before going to production

- **Authentication.** `APP_CLIENT_TOKEN` only stops casual abuse, because anyone can extract it
  from the APK. Once real sign-in replaces the mock OTP in `src/data/api.ts`, verify the user's
  session token in `requireApp()` in `src/index.ts`.
- **Rate limits.** The built-in limiter is in-memory and per instance. Use your host's limiter
  or Redis when you run more than one instance.
- **Cost.** Each Talk Test is 4 short transcriptions plus 1 Claude call. Insights are cached on
  the phone and requested at most once a day, or when there's new activity.

## Tests

```bash
npm test        # unit tests for the timing metrics
npm run typecheck
```
