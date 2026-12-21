import assert from 'node:assert/strict';
import { test } from 'node:test';
import { timing, timingScores } from './speech.ts';
import type { Word } from './transcribe.ts';

/** n words, each 0.3s long with `gap` seconds between them. */
function words(n: number, gap: number, logprob = -0.05): Word[] {
  return Array.from({ length: n }, (_, i) => ({ text: `w${i}`, start: i * (0.3 + gap), end: i * (0.3 + gap) + 0.3, logprob }));
}

test('timing measures speed and long pauses', () => {
  const t = timing([...words(10, 0.1), ...words(10, 0.1).map((w) => ({ ...w, start: w.start + 7, end: w.end + 7 }))]);
  assert.equal(t.words, 20);
  assert.equal(t.longPauses, 1);
  assert.ok(t.longestPauseSec >= 3);
});

test('timing handles silence', () => {
  assert.deepEqual(timing([]), { words: 0, speakingSec: 0, wpm: 0, longPauses: 0, longestPauseSec: 0, meanConfidence: null });
});

test('conversational pace scores full marks, slow halting speech scores lower', () => {
  const normal = timingScores([timing(words(140, 0.13))]);
  assert.ok(normal.wpm >= 110 && normal.wpm <= 170, `wpm ${normal.wpm}`);
  assert.equal(normal.speed, 100);
  assert.equal(normal.pauses, 100);

  const halting = timingScores([timing(words(20, 2.5, -0.9))]);
  assert.ok(halting.speed < normal.speed);
  assert.ok(halting.pauses < normal.pauses);
  assert.ok((halting.clarity ?? 0) < (normal.clarity ?? 0));
});

test('scores stay within 20-100', () => {
  const s = timingScores([timing(words(5, 10, -3))]);
  for (const v of [s.speed, s.pauses, s.clarity ?? 20]) assert.ok(v >= 20 && v <= 100);
});
