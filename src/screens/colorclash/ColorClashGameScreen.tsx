import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Header, Screen, nativeDriver } from '../../components/ui';
import GameResults from '../../components/GameResults';
import { useConfirm } from '../../components/confirm';
import { buzz } from '../../components/haptics';
import { loadGameStats, recordSession } from '../../data/gameStats';
import { P } from '../pattern/palette';
import { INK, INK_KEYS, InkKey, ROUND_SECS } from './colors';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

const LEVELS = [
  { congruent: 0.3, bonusMs: 2200, shuffle: false },
  { congruent: 0.15, bonusMs: 1900, shuffle: false },
  { congruent: 0, bonusMs: 1600, shuffle: false },
  { congruent: 0, bonusMs: 1400, shuffle: true },
  { congruent: 0, bonusMs: 1200, shuffle: true },
];
const LEVEL_EVERY = 5;
const BASE = 50;
const FAST_BONUS = 25;
const LAST_RT_KEY = 'neurotrack:colorclash:lastRt';

type Item = { word: InkKey; ink: InkKey; shownAt: number; order: InkKey[] };
type Feedback = { picked: InkKey; ok: boolean; fast: boolean; points: number } | null;
type Result = { score: number; accuracy: number; avgRt: number | null; bestStreak: number; answered: number; level: number; delta: number | null; prevRt: number | null; trend: number[] };

const shuffled = <T,>(a: readonly T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const pickOther = (not: InkKey) => {
  const rest = INK_KEYS.filter((k) => k !== not);
  return rest[Math.floor(Math.random() * rest.length)];
};

function makeItem(level: number, prev?: Item): Item {
  const cfg = LEVELS[level - 1];
  let ink: InkKey = INK_KEYS[Math.floor(Math.random() * 4)];
  if (prev && ink === prev.ink && Math.random() < 0.7) ink = pickOther(ink);
  const word = Math.random() < cfg.congruent ? ink : pickOther(ink);
  return { word, ink, shownAt: Date.now(), order: cfg.shuffle ? shuffled(INK_KEYS) : [...INK_KEYS] };
}

const freshTotals = () => ({ correct: 0, total: 0, rts: [] as number[], best: 0, run: 0, level: 1, score: 0, done: false });

export default function ColorClashGameScreen({ navigation }: RootProps<'ColorClashGame'>) {
  const { t } = useT();
  const label = (k: InkKey) => t(`cc.${k}`);
  const ask = useConfirm();
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [item, setItem] = useState<Item>(() => makeItem(1));
  const [run, setRun] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [left, setLeft] = useState(ROUND_SECS);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [toast, setToast] = useState('');
  const [round, setRound] = useState(0);
  const totals = useRef(freshTotals());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const time = useRef(new Animated.Value(1)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const gain = useRef(new Animated.Value(0)).current;
  const toastV = useRef(new Animated.Value(0)).current;
  const streakV = useRef(new Animated.Value(0)).current;

  const finish = useCallback(async () => {
    const s = totals.current;
    if (s.done) return;
    s.done = true;
    const avgRt = s.rts.length ? Math.round((s.rts.reduce((a, b) => a + b, 0) / s.rts.length / 1000) * 100) / 100 : null;
    const accuracy = s.total ? Math.round((s.correct / s.total) * 100) : 0;
    const [rawRt, stats] = await Promise.all([AsyncStorage.getItem(LAST_RT_KEY), loadGameStats()]);
    const prevRt = rawRt != null ? Number(rawRt) : null;
    if (avgRt != null) await AsyncStorage.setItem(LAST_RT_KEY, String(avgRt));
    const prev = stats.colorclash;
    const delta = prev && prev.last > 0 ? Math.round(((s.score - prev.last) / prev.last) * 100) : null;
    const trend = [...(prev?.recent ?? []), s.score].slice(-8);
    await recordSession('colorclash', s.score);
    setResult({ score: s.score, accuracy, avgRt, bestStreak: s.best, answered: s.total, level: s.level, delta, prevRt, trend });
    buzz.win();
  }, []);

  // Round timer.
  useEffect(() => {
    if (result) return;
    time.setValue(1);
    Animated.timing(time, { toValue: 0, duration: ROUND_SECS * 1000, easing: Easing.linear, useNativeDriver: false }).start();
    const start = Date.now();
    const id = setInterval(() => {
      const l = Math.max(0, ROUND_SECS - Math.floor((Date.now() - start) / 1000));
      setLeft(l);
      if (l <= 0) {
        clearInterval(id);
        finish();
      }
    }, 250);
    return () => clearInterval(id);
  }, [round, result, finish, time]);

  const showToast = (msg: string) => {
    setToast(msg);
    toastV.setValue(0);
    Animated.sequence([
      Animated.timing(toastV, { toValue: 1, duration: 200, useNativeDriver: nativeDriver }),
      Animated.delay(900),
      Animated.timing(toastV, { toValue: 0, duration: 250, useNativeDriver: nativeDriver }),
    ]).start();
  };

  const answer = (picked: InkKey) => {
    if (feedback || totals.current.done) return;
    const s = totals.current;
    const rt = Date.now() - item.shownAt;
    const ok = picked === item.ink;
    s.total += 1;
    setAnswered(s.total);
    let points = 0;
    let fast = false;
    if (!ok) {
      s.run = 0;
      buzz.bad();
      Animated.sequence([10, -10, 6, -6, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 55, useNativeDriver: nativeDriver }))).start();
      showToast(t('cc.oops', { c: label(item.ink) }));
    } else {
      s.correct += 1;
      s.run += 1;
      s.best = Math.max(s.best, s.run);
      if (item.word !== item.ink) s.rts.push(rt);
      fast = rt < LEVELS[s.level - 1].bonusMs;
      points = BASE + (fast ? FAST_BONUS : 0) + Math.min(s.run, 10) * 2;
      s.score += points;
      buzz.ok();
      Animated.sequence([
        Animated.timing(pop, { toValue: 1.05, duration: 90, useNativeDriver: nativeDriver }),
        Animated.spring(pop, { toValue: 1, useNativeDriver: nativeDriver, speed: 20, bounciness: 8 }),
      ]).start();
      gain.setValue(0);
      Animated.timing(gain, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
      if (s.correct % LEVEL_EVERY === 0 && s.level < LEVELS.length) {
        s.level += 1;
        setLevel(s.level);
        showToast(t('cc.lvUp', { n: s.level }));
      } else {
        showToast(fast ? t('cc.fast', { n: FAST_BONUS }) : t('cc.correct', { n: points }));
      }
      if (s.run >= 3) {
        streakV.setValue(0);
        Animated.timing(streakV, { toValue: 1, duration: 200, useNativeDriver: nativeDriver }).start();
      }
    }
    setScore(s.score);
    setRun(s.run);
    setFeedback({ picked, ok, fast, points });
    later(() => {
      setFeedback(null);
      setItem((prev) => makeItem(totals.current.level, prev));
    }, ok ? 520 : 900);
  };

  const quit = () => ask(
    { title: t('c.quitTitle'), message: t('c.quitMsg'), confirmText: t('c.quit'), cancelText: t('c.keepPlaying'), destructive: true },
    () => navigation.goBack(),
  );

  const restart = () => {
    totals.current = freshTotals();
    setScore(0); setLevel(1); setRun(0); setAnswered(0); setLeft(ROUND_SECS);
    setFeedback(null); setItem(makeItem(1)); setResult(null);
    setRound((r) => r + 1);
  };

  if (result) {
    const stars = result.accuracy >= 90 && result.answered >= 10 ? 3 : result.accuracy >= 70 ? 2 : result.answered ? 1 : 0;
    const s = result.avgRt != null ? result.avgRt.toFixed(2) : '–';
    let insight = t('cc.ins0');
    if (result.answered && result.avgRt != null) {
      if (result.prevRt == null) insight = t('cc.insFirst', { s });
      else {
        const d = Math.round((result.prevRt - result.avgRt) * 100) / 100;
        if (d > 0.05) insight = t('cc.insBetter', { s: d.toFixed(2) });
        else if (d < -0.05) insight = t('cc.insWorse', { s });
        else insight = t('cc.insSame', { s });
      }
    }
    return (
      <GameResults
        stars={stars}
        title={!result.answered ? t('cc.title0') : stars === 3 ? t('cc.title1') : stars === 2 ? t('cc.title2') : t('cc.title3')}
        sub={t('cc.sub', { s: ROUND_SECS, l: result.level })}
        score={result.score}
        delta={result.delta}
        stats={[
          { v: `${result.accuracy}%`, l: t('c.accuracy') },
          { v: result.avgRt != null ? `${s}s` : '–', l: t('c.avgReaction') },
          { v: String(result.bestStreak), l: t('c.bestStreak') },
        ]}
        insight={insight}
        trend={result.trend}
        onAgain={restart}
        onBack={() => navigation.navigate('Main', { screen: 'Test' })}
        onInsights={() => navigation.navigate('Main', { screen: 'Insights' })}
      />
    );
  }

  const low = left <= 5;
  const ink = INK[item.ink];

  return (
    <Screen edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header
        title={t('c.brainGame')}
        onBack={quit}
        right={<Pressable onPress={quit} hitSlop={10}><Text style={styles.quit}>{t('c.quitTest')}</Text></Pressable>}
      />
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { width: time.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: low ? '#F04438' : '#FFC700' }]} />
      </View>
      <View style={styles.metaRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={styles.metaText}>{t('c.score')} {score.toLocaleString('en-IN')}</Text>
          <Animated.Text style={[styles.gain, { opacity: gain.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }), transform: [{ translateY: gain.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }] }]}>
            {feedback?.ok ? `+${feedback.points}` : ''}
          </Animated.Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[styles.level, { color: P.indigo }]}>Lv {level}</Text>
          <Ionicons name="timer-outline" size={15} color={low ? '#F04438' : P.sub} />
          <Text style={[styles.time, { color: P.ink }, low && { color: '#F04438' }]}> {left}s</Text>
        </View>
      </View>

      <View style={styles.tag}><Text style={styles.tagText}>{t('cc.tag')}</Text></View>

      <Animated.View
        style={[styles.card, {
          borderColor: feedback ? (feedback.ok ? '#3CC48F' : '#F97066') : '#ECEEF5',
          backgroundColor: feedback ? (feedback.ok ? '#EFFBF5' : '#FFF3F2') : '#fff',
          transform: [{ translateX: shake }, { scale: pop }],
        }]}
      >
        <Text style={styles.cardHint}>
          {feedback && !feedback.ok ? t('cc.says', { w: label(item.word).toUpperCase(), i: label(item.ink).toUpperCase() }) : t('cc.what')}
        </Text>
        <Text style={[styles.word, { color: ink }]} adjustsFontSizeToFit numberOfLines={1}>{label(item.word).toUpperCase()}</Text>
        <Animated.View pointerEvents="none" style={[styles.toast, { backgroundColor: feedback && !feedback.ok ? '#F04438' : P.indigo, opacity: toastV, transform: [{ translateY: toastV.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] }) }] }]}>
          <Ionicons name="flash" size={13} color="#fff" />
          <Text style={styles.toastText}> {toast}</Text>
        </Animated.View>
      </Animated.View>

      <View style={styles.status}>
        <View style={styles.statusRow}>
          <Text style={styles.statusLeft}>
            {run >= 2 ? <Text style={{ color: '#12A26B' }}>{t('cc.row', { n: run })}</Text> : t('cc.quick')}
          </Text>
          <Text style={styles.statusRight}>{t('cc.lv', { n: level })}</Text>
        </View>
        <View style={styles.thin}>
          <View style={[styles.thinFill, { width: `${((answered ? totals.current.correct % LEVEL_EVERY : 0) / LEVEL_EVERY) * 100}%`, backgroundColor: run >= 3 ? '#16A97A' : '#4C8DFF' }]} />
        </View>
      </View>

      <View style={styles.options}>
        {item.order.map((k) => {
          const state = feedback && feedback.picked === k ? (feedback.ok ? 'ok' : 'bad') : feedback && !feedback.ok && k === item.ink ? 'ok' : undefined;
          return (
            <Pressable
              key={k}
              onPress={() => answer(k)}
              accessibilityRole="button"
              accessibilityLabel={label(k)}
              style={({ pressed }) => [styles.opt, state === 'ok' && styles.optOk, state === 'bad' && styles.optBad, pressed && !state && { transform: [{ scale: 0.96 }], backgroundColor: '#F4F6FF' }]}
            >
              <View style={[styles.optDot, { backgroundColor: INK[k] }]} />
              <Text style={styles.optText}>{label(k)}</Text>
              {state === 'ok' && <Ionicons name="checkmark" size={22} color="#16A97A" />}
              {state === 'bad' && <Ionicons name="close" size={22} color="#F04438" />}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  quit: { color: '#2F6BFF', fontSize: 15, fontWeight: '500' },
  barTrack: { height: 12, backgroundColor: '#F3E9B8', borderRadius: 3, overflow: 'hidden', marginTop: 4 },
  barFill: { height: 12, borderRadius: 3 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  metaText: { fontSize: 13, color: P.sub, fontWeight: '500' },
  gain: { marginLeft: 8, fontSize: 13, fontWeight: '800', color: '#16A97A' },
  level: { fontSize: 12, fontWeight: '700', backgroundColor: '#ECE9FF', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, marginRight: 10, overflow: 'hidden' },
  time: { fontSize: 14, fontWeight: '600' },
  tag: { alignSelf: 'center', backgroundColor: '#E6E9FF', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, marginTop: 14 },
  tagText: { fontSize: 12, fontWeight: '700', color: '#2F6BFF' },
  card: { height: 230, borderRadius: 26, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 12, paddingHorizontal: 18 },
  cardHint: { fontSize: 14, color: '#1B1A4A', fontWeight: '500', letterSpacing: 0.2 },
  word: { fontSize: 68, fontWeight: '900', letterSpacing: -1, marginTop: 10 },
  toast: { position: 'absolute', top: 14, flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  toastText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  status: { backgroundColor: '#fff', borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, marginTop: 14, borderWidth: 1, borderColor: '#E9ECF5' },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statusLeft: { fontSize: 14, fontWeight: '700', color: '#1B1A4A' },
  statusRight: { fontSize: 14, color: '#3D7BFF', fontWeight: '700' },
  thin: { height: 8, backgroundColor: '#E5E9F3', borderRadius: 4, marginTop: 10, overflow: 'hidden' },
  thinFill: { height: 8, borderRadius: 4 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  opt: { width: '47.5%', flexGrow: 1, height: 60, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#ECEEF5', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  optOk: { borderColor: '#3CC48F', backgroundColor: '#EFFBF5' },
  optBad: { borderColor: '#F97066', backgroundColor: '#FFF3F2' },
  optDot: { width: 28, height: 28, borderRadius: 14 },
  optText: { flex: 1, fontSize: 18, fontWeight: '600', color: '#1B1A4A', marginLeft: 12 },
});
