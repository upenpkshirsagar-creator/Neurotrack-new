import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Header, Screen, useCountdown } from '../../components/ui';
import GameResults from '../../components/GameResults';
import { useConfirm } from '../../components/confirm';
import { buzz } from '../../components/haptics';
import { loadGameStats, recordSession } from '../../data/gameStats';
import { P } from './palette';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';
import { timeScale } from '../../data/settings';

const LEVELS = [
  { label: 'pr.l1', tiles: 3 },
  { label: 'pr.l2', tiles: 4 },
  { label: 'pr.l3', tiles: 5 },
  { label: 'pr.l4', tiles: 6 },
];
const ROUNDS = LEVELS.length;
const BASE_WATCH = 3;
const BASE_ROUND = 30;
const LAST_KEY = 'neurotrack:pattern:last';
const LAST_MAX_KEY = 'neurotrack:pattern:lastMax';

type Phase = 'watch' | 'recall' | 'reveal' | 'done';
type Mark = 'ok' | 'bad';
type Result = {
  score: number; accuracy: number; streak: number; seconds: number; maxTiles: number; perfect: number;
  delta: number | null; prevMax: number | null; trend: number[];
};

function makePattern(n: number) {
  const a = Array.from({ length: 9 }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return new Set(a.slice(0, n));
}

const freshTotals = () => ({ shown: 0, found: 0, score: 0, streak: 0, best: 0, maxTiles: 0, perfect: 0, start: Date.now() });

export default function PatternGameScreen({ navigation }: RootProps<'PatternGame'>) {
  const [WATCH_SECONDS] = useState(() => BASE_WATCH * timeScale());
  const [ROUND_SECONDS] = useState(() => BASE_ROUND * timeScale());
  const { t } = useT();
  const ask = useConfirm();
  const [round, setRound] = useState(1);
  const [pattern, setPattern] = useState(() => makePattern(LEVELS[0].tiles));
  const [phase, setPhase] = useState<Phase>('watch');
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const [watchLeft, setWatchLeft] = useState(WATCH_SECONDS);
  const [result, setResult] = useState<Result | null>(null);
  const [roundKey, setRoundKey] = useState(0);
  const totals = useRef(freshTotals());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(async () => {
    const s = totals.current;
    const accuracy = s.shown ? Math.round((s.found / s.shown) * 100) : 0;
    const [lastRaw, lastMaxRaw, stats] = await Promise.all([
      AsyncStorage.getItem(LAST_KEY), AsyncStorage.getItem(LAST_MAX_KEY), loadGameStats(),
    ]);
    const prevLast = lastRaw != null ? Number(lastRaw) : null;
    const prevMax = lastMaxRaw != null ? Number(lastMaxRaw) : null;
    const delta = prevLast ? Math.round(((s.score - prevLast) / prevLast) * 100) : null;
    await AsyncStorage.setItem(LAST_KEY, String(s.score));
    await AsyncStorage.setItem(LAST_MAX_KEY, String(s.maxTiles));
    const trend = [...(stats.pattern?.recent ?? []), s.score].slice(-8);
    await recordSession('pattern', s.score);
    setResult({
      score: s.score, accuracy, streak: s.best, seconds: Math.round((Date.now() - s.start) / 1000),
      maxTiles: s.maxTiles, perfect: s.perfect, delta, prevMax, trend,
    });
    setPhase('done');
    buzz.win();
  }, []);

  const endRound = useCallback((found: number, mistakes: number, size: number) => {
    const s = totals.current;
    const perfect = found === size && mistakes === 0;
    s.shown += size;
    s.found += found;
    s.score += found * 10 + (perfect ? 20 : 0);
    if (perfect) {
      s.perfect += 1;
      s.maxTiles = Math.max(s.maxTiles, size);
    }
    s.streak = perfect ? s.streak + 1 : 0;
    s.best = Math.max(s.best, s.streak);
    setPhase('reveal');
    later(() => {
      if (round >= ROUNDS) {
        finish();
        return;
      }
      setPattern(makePattern(LEVELS[round].tiles));
      setMarks({});
      setRound((r) => r + 1);
      setRoundKey((k) => k + 1);
      setPhase('watch');
    }, 900);
  }, [round, finish]);

  // Watch phase: show the pattern for a few seconds.
  useEffect(() => {
    if (phase !== 'watch') return;
    setWatchLeft(WATCH_SECONDS);
    let left = WATCH_SECONDS;
    const id = setInterval(() => {
      left -= 1;
      setWatchLeft(left);
      if (left <= 0) {
        clearInterval(id);
        setPhase('recall');
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase, roundKey]);

  const okCount = Object.values(marks).filter((m) => m === 'ok').length;
  const badCount = Object.values(marks).filter((m) => m === 'bad').length;

  const recallLeft = useCountdown(ROUND_SECONDS, phase === 'recall', () => endRound(okCount, badCount, pattern.size), roundKey);

  const tap = (i: number) => {
    if (phase !== 'recall' || marks[i]) return;
    const hit = pattern.has(i);
    const next = { ...marks, [i]: (hit ? 'ok' : 'bad') as Mark };
    setMarks(next);
    if (hit) buzz.ok(); else buzz.bad();
    const ok = Object.values(next).filter((m) => m === 'ok').length;
    const bad = Object.values(next).filter((m) => m === 'bad').length;
    if (ok === pattern.size || bad >= 2) endRound(ok, bad, pattern.size);
  };

  const quit = () => ask(
    { title: t('c.quitTitle'), message: t('c.quitMsg'), confirmText: t('c.quit'), cancelText: t('c.keepPlaying'), destructive: true },
    () => navigation.goBack(),
  );

  const restart = () => {
    totals.current = freshTotals();
    setResult(null);
    setRound(1);
    setPattern(makePattern(LEVELS[0].tiles));
    setMarks({});
    setRoundKey((k) => k + 1);
    setPhase('watch');
  };

  if (phase === 'done' && result) {
    const stars = result.accuracy >= 90 ? 3 : result.accuracy >= 60 ? 2 : 1;
    const insight = result.perfect === 0
      ? t('pr.ins0')
      : result.prevMax != null && result.maxTiles > result.prevMax
        ? t('pr.insMore', { n: result.maxTiles, d: result.maxTiles - result.prevMax })
        : t('pr.insSame', { n: result.maxTiles });
    return (
      <GameResults
        stars={stars}
        title={result.accuracy >= 85 ? t('pr.title1') : result.accuracy < 60 ? t('pr.title3') : t('pr.title2')}
        sub={t('pr.sub', { p: result.perfect, r: ROUNDS })}
        score={result.score}
        delta={result.delta}
        stats={[
          { v: `${result.accuracy}%`, l: t('c.accuracy') },
          { v: String(result.streak), l: t('c.bestStreak') },
          { v: `${result.seconds}s`, l: t('pr.time') },
        ]}
        insight={insight}
        trend={result.trend}
        onAgain={restart}
        onBack={() => navigation.navigate('Main', { screen: 'Test' })}
        onInsights={() => navigation.navigate('Main', { screen: 'Insights' })}
      />
    );
  }

  const isRecall = phase === 'recall' || phase === 'reveal';
  const level = LEVELS[round - 1];
  const left = phase === 'watch' ? watchLeft : recallLeft;
  const pct = phase === 'watch' ? watchLeft / WATCH_SECONDS : recallLeft / ROUND_SECONDS;

  return (
    <Screen edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header
        title={t('c.brainGame')}
        onBack={quit}
        right={<Pressable onPress={quit} hitSlop={10}><Text style={styles.quit}>{t('c.quitTest')}</Text></Pressable>}
      />
      <Text style={styles.round}>
        {t('c.round', { n: round, total: ROUNDS })}{'  •  '}<Text style={{ fontWeight: '700' }}>{t(level.label)}</Text>
      </Text>
      <View style={{ marginTop: 6 }}>
        <View style={styles.barTrack}><View style={[styles.barFill, { width: `${Math.max(0, pct) * 100}%` }]} /></View>
        <View style={styles.timer}>
          <Ionicons name="time-outline" size={14} color={P.sub} />
          <Text style={styles.timerText}> {left}s</Text>
        </View>
      </View>

      <View style={{ alignItems: 'center', marginTop: isRecall ? 6 : 14 }}>
        <View style={[styles.tag, { backgroundColor: isRecall ? '#E6E6FF' : '#FFF1CC' }]}>
          <Text style={[styles.tagText, { color: isRecall ? '#2F6BFF' : '#B07A00' }]}>{isRecall ? t('pr.turn') : t('pr.watch')}</Text>
        </View>
        <Text style={styles.heading}>{isRecall ? t('pr.tap') : t('pr.remember')}</Text>
      </View>

      <View style={styles.grid}>
        {[0, 1, 2].map((r) => (
          <View key={r} style={styles.gridRow}>
            {[0, 1, 2].map((c) => {
              const i = r * 3 + c;
              const m = marks[i];
              const inPattern = pattern.has(i);
              const lit = phase === 'watch' && inPattern;
              const missed = phase === 'reveal' && inPattern && !m;
              const bg = m === 'ok' ? '#12B76A' : m === 'bad' ? P.red : lit || missed ? P.indigo : P.indigoSoft;
              return (
                <Pressable
                  key={c}
                  onPress={() => tap(i)}
                  style={[styles.tile, { backgroundColor: bg, opacity: missed ? 0.55 : 1 }]}
                  accessibilityLabel={`Tile ${i + 1}`}
                >
                  {m === 'ok' && <Ionicons name="checkmark" size={42} color="#fff" />}
                  {m === 'bad' && <Ionicons name="close" size={42} color="#fff" />}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.statusCard}>
        <View style={styles.statusRow}>
          <Text style={styles.statusLeft}>{isRecall ? t('pr.hidden') : t('pr.hiding', { n: watchLeft })}</Text>
          <Text style={styles.statusRight}>{t('pr.tiles', { n: pattern.size })}</Text>
        </View>
        <View style={styles.thin}>
          <View style={[styles.thinFill, { width: `${isRecall ? (okCount / pattern.size) * 100 : 100}%` }]} />
        </View>
      </View>
      {isRecall && (
        <View style={styles.foundCard}>
          <Text style={styles.foundText}>{t('pr.found', { a: okCount, b: pattern.size })}</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  quit: { color: '#2F6BFF', fontSize: 15, fontWeight: '500' },
  round: { fontSize: 15, color: P.ink, marginTop: 2 },
  barTrack: { height: 12, backgroundColor: '#F3E9B8', borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 12, backgroundColor: '#FFC700', borderRadius: 3 },
  timer: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 6 },
  timerText: { fontSize: 13, color: P.sub },
  tag: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6 },
  tagText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
  heading: { fontSize: 26, fontWeight: '800', color: '#1B1A4A', marginTop: 10, marginBottom: 14, letterSpacing: -0.5 },
  grid: { paddingHorizontal: 28, gap: 12 },
  gridRow: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, aspectRatio: 1, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  statusCard: { backgroundColor: '#fff', borderRadius: 22, paddingVertical: 16, paddingHorizontal: 16, marginTop: 16, borderWidth: 1, borderColor: '#E9ECF5' },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statusLeft: { fontSize: 15, fontWeight: '700', color: '#1B1A4A' },
  statusRight: { fontSize: 15, color: '#3D7BFF', fontWeight: '700' },
  thin: { height: 8, backgroundColor: '#E5E9F3', borderRadius: 4, marginTop: 12, overflow: 'hidden' },
  thinFill: { height: 8, backgroundColor: '#4C8DFF', borderRadius: 4 },
  foundCard: { backgroundColor: '#fff', borderRadius: 22, paddingVertical: 20, marginTop: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E9ECF5' },
  foundText: { fontSize: 15, fontWeight: '600', color: '#5B5F7E' },
});
