import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, Screen, nativeDriver } from '../../components/ui';
import GameResults from '../../components/GameResults';
import { useConfirm } from '../../components/confirm';
import { buzz } from '../../components/haptics';
import { loadGameStats, recordSession } from '../../data/gameStats';
import { P } from '../pattern/palette';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

const TOTAL_CARDS = 30;
const MAX_N = 4;
const MATCH_RATE = 0.35;
const SESSION_MS = 120000;
const TEAL = '#14B39A';
type Sym = { icon: keyof typeof Ionicons.glyphMap; color: string };
const SYMBOLS: Sym[] = [
  { icon: 'ellipse', color: '#14B39A' },
  { icon: 'square', color: '#A78BFA' },
  { icon: 'star', color: '#F5B400' },
  { icon: 'triangle', color: '#FF7A59' },
  { icon: 'heart', color: '#F0507A' },
  { icon: 'water', color: '#3B82F6' },
];

type Result = { score: number; accuracy: number; avgRt: number | null; cards: number; maxN: number; delta: number | null; trend: number[] };
type Feedback = { ok: boolean; match: boolean; points: number } | null;

const fresh = () => ({ score: 0, correct: 0, total: 0, lvlCorrect: 0, lvlTotal: 0, maxN: 1, rts: [] as number[], shownAt: 0, busy: false });

export default function EchoGameScreen({ navigation }: RootProps<'EchoGame'>) {
  const { t } = useT();
  const ask = useConfirm();
  const [n, setN] = useState(1);
  const [seq, setSeq] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [fb, setFb] = useState<Feedback>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [left, setLeft] = useState(SESSION_MS / 1000);
  const [result, setResult] = useState<Result | null>(null);
  const [runKey, setRunKey] = useState(0);
  const s = useRef(fresh());
  const nRef = useRef(1);
  const seqRef = useRef<number[]>([]);
  const ended = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const flip = useRef(new Animated.Value(0)).current;
  const time = useRef(new Animated.Value(1)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const toastV = useRef(new Animated.Value(0)).current;

  const finish = useCallback(async () => {
    if (ended.current) return;
    ended.current = true;
    timers.current.forEach(clearTimeout);
    const st = s.current;
    const accuracy = st.total ? Math.round((st.correct / st.total) * 100) : 0;
    const avgRt = st.rts.length ? Math.round(st.rts.reduce((a, b) => a + b, 0) / st.rts.length) : null;
    const stats = await loadGameStats();
    const prev = stats.echo;
    const delta = prev && prev.last > 0 ? Math.round(((st.score - prev.last) / prev.last) * 100) : null;
    const trend = [...(prev?.recent ?? []), st.score].slice(-8);
    await recordSession('echo', st.score);
    buzz.win();
    setResult({ score: st.score, accuracy, avgRt, cards: seqRef.current.length, maxN: st.maxN, delta, trend });
  }, []);

  const showToast = (text: string) => {
    setToast(text);
    toastV.setValue(0);
    Animated.timing(toastV, { toValue: 1, duration: 220, useNativeDriver: nativeDriver }).start();
    later(() => Animated.timing(toastV, { toValue: 0, duration: 260, useNativeDriver: nativeDriver }).start(() => setToast(null)), 1200);
  };

  const deal = useCallback(() => {
    const cur = seqRef.current;
    if (cur.length >= TOTAL_CARDS) {
      finish();
      return;
    }
    const k = nRef.current;
    let next: number;
    if (cur.length >= k && Math.random() < MATCH_RATE) next = cur[cur.length - k];
    else {
      do next = Math.floor(Math.random() * SYMBOLS.length);
      while (cur.length >= k && next === cur[cur.length - k]);
    }
    const ns = [...cur, next];
    seqRef.current = ns;
    setSeq(ns);
    setFb(null);
    flip.setValue(0);
    Animated.timing(flip, { toValue: 1, duration: 320, easing: Easing.out(Easing.back(1.4)), useNativeDriver: nativeDriver }).start();
    s.current.shownAt = Date.now();
    s.current.busy = false;
    // The first n cards only need to be remembered.
    if (ns.length <= k) later(deal, 1500);
  }, [finish, flip]);

  useEffect(() => {
    if (result) return;
    ended.current = false;
    time.setValue(1);
    Animated.timing(time, { toValue: 0, duration: SESSION_MS, easing: Easing.linear, useNativeDriver: false }).start();
    const start = Date.now();
    const id = setInterval(() => {
      const l = Math.max(0, Math.ceil((SESSION_MS - (Date.now() - start)) / 1000));
      setLeft(l);
      if (l <= 0) { clearInterval(id); finish(); }
    }, 250);
    later(deal, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey]);

  const adapt = () => {
    const st = s.current;
    if (st.lvlTotal < 5) return;
    const acc = st.lvlCorrect / st.lvlTotal;
    let k = nRef.current;
    if (acc >= 0.8 && k < MAX_N) {
      k += 1;
      showToast(t('ec.levelUp', { n: k }));
    } else if (acc < 0.5 && k > 1) {
      k -= 1;
      showToast(t('ec.levelDown', { n: k }));
    } else return;
    nRef.current = k;
    setN(k);
    st.maxN = Math.max(st.maxN, k);
    st.lvlCorrect = 0;
    st.lvlTotal = 0;
  };

  const answer = (saysMatch: boolean) => {
    const st = s.current;
    const cur = seqRef.current;
    const k = nRef.current;
    if (st.busy || ended.current || cur.length <= k) return;
    st.busy = true;
    const match = cur[cur.length - 1] === cur[cur.length - 1 - k];
    const ok = saysMatch === match;
    const rt = Date.now() - st.shownAt;
    st.total += 1;
    st.lvlTotal += 1;
    let points = 0;
    if (ok) {
      st.correct += 1;
      st.lvlCorrect += 1;
      st.rts.push(rt);
      points = 10 * k + Math.max(0, Math.round(5 * (1 - rt / 1500)));
      st.score += points;
      setScore(st.score);
      buzz.ok();
      pop.setValue(0);
      Animated.timing(pop, { toValue: 1, duration: 600, useNativeDriver: nativeDriver }).start();
    } else buzz.bad();
    setFb({ ok, match, points });
    adapt();
    later(deal, ok ? 750 : 1150);
  };

  const quit = () => ask(
    { title: t('c.quitTitle'), message: t('c.quitMsg'), confirmText: t('c.quit'), cancelText: t('c.keepPlaying'), destructive: true },
    () => navigation.goBack(),
  );

  const restart = () => {
    s.current = fresh();
    nRef.current = 1;
    seqRef.current = [];
    setN(1); setSeq([]); setScore(0); setFb(null); setResult(null); setLeft(SESSION_MS / 1000);
    setRunKey((r) => r + 1);
  };

  if (result) {
    const stars = result.accuracy >= 85 && result.maxN >= 3 ? 3 : result.accuracy >= 65 || result.maxN >= 2 ? 2 : 1;
    const nextN = Math.min(MAX_N, result.maxN + 1);
    return (
      <GameResults
        stars={stars}
        title={stars === 3 ? t('ec.title1') : stars === 2 ? t('ec.title2') : t('ec.title3')}
        sub={t('ec.sub', { n: result.maxN })}
        score={result.score}
        delta={result.delta}
        stats={[
          { v: `${result.accuracy}%`, l: t('c.accuracy') },
          { v: result.avgRt != null ? `${(result.avgRt / 1000).toFixed(1)}s` : '–', l: t('c.avgReaction') },
          { v: String(result.cards), l: t('ec.cards') },
        ]}
        insight={result.accuracy >= 75 && result.maxN < MAX_N
          ? t('ec.ins', { n: result.maxN, a: result.accuracy, m: nextN })
          : t('ec.insHold', { n: result.maxN, a: result.accuracy })}
        trend={result.trend}
        onAgain={restart}
        onBack={() => navigation.navigate('Main', { screen: 'Test' })}
        onInsights={() => navigation.navigate('Main', { screen: 'Insights' })}
      />
    );
  }

  const cur = seq[seq.length - 1];
  const sym = cur != null ? SYMBOLS[cur] : null;
  const memorising = seq.length <= n;
  const history = Array.from({ length: n }, (_, i) => seq[seq.length - 1 - n + i]);
  const low = left <= 10;
  const border = fb ? (fb.ok ? '#22C55E' : '#F04438') : '#EEF0F6';
  let msg = memorising ? t('ec.memorise') : t('ec.decide');
  let msgColor = '#1B1A4A';
  if (fb) {
    msgColor = fb.ok ? '#16A34A' : '#E5484D';
    if (!fb.ok) msg = fb.match ? t('ec.badNo') : t('ec.badMatch');
    else if (!fb.match) msg = t('ec.okNo', { p: fb.points });
    else msg = n === 1 ? t('ec.okMatch1', { p: fb.points }) : t('ec.okMatch', { n, p: fb.points });
  }
  const disabled = memorising || !!fb;

  return (
    <Screen edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header
        title={t('c.brainGame')}
        onBack={quit}
        right={<Pressable onPress={quit} hitSlop={10}><Text style={styles.quit}>{t('c.quitTest')}</Text></Pressable>}
      />
      <View style={styles.topRow}>
        <Text style={[styles.levelTxt, { color: P.ink }]}>
          {t('c.level', { n })}{'  •  '}<Text style={{ fontWeight: '700', color: TEAL }}>{n}-back</Text>
        </Text>
        <Text style={[styles.scoreTxt, { color: P.indigo }]}>{t('c.score')} {score}</Text>
      </View>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { width: time.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: low ? '#F04438' : '#FFC700' }]} />
      </View>
      <View style={styles.timer}>
        <Ionicons name="timer-outline" size={15} color={low ? '#F04438' : P.sub} />
        <Text style={[styles.timerText, { color: low ? '#F04438' : P.ink }]}> {left}s</Text>
      </View>

      <View style={styles.history}>
        {history.map((h, i) => {
          const target = i === 0;
          const hs = h != null ? SYMBOLS[h] : null;
          return (
            <View key={i} style={[styles.slot, target && !memorising && styles.slotTarget, !target && { opacity: 0.4 }]}>
              {hs ? <Ionicons name={hs.icon} size={26} color={hs.color} /> : <Text style={styles.q}>?</Text>}
              <Text style={styles.ago}>{t('ec.ago', { n: n - i })}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.tag}>
        <Text style={styles.tagText}>{n === 1 ? t('ec.sameAs1') : t('ec.sameAsN', { n })}</Text>
      </View>

      <View style={{ alignItems: 'center', marginTop: 14, flex: 1 }}>
        <Animated.View style={[styles.card, {
          borderColor: border,
          opacity: flip,
          transform: [{ perspective: 800 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['80deg', '0deg'] }) }, { scale: flip.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
        }]}>
          {sym && <Ionicons name={sym.icon} size={96} color={sym.color} />}
          <Text style={styles.now}>{t('ec.now')}</Text>
          <Animated.View pointerEvents="none" style={[styles.pts, { backgroundColor: TEAL, opacity: pop.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [6, -10] }) }] }]}>
            <Ionicons name="flash" size={13} color="#fff" />
            <Text style={styles.ptsText}> +{fb?.points ?? 0}</Text>
          </Animated.View>
        </Animated.View>
        <Text style={[styles.msg, { color: msgColor }]}>{msg}</Text>
        {toast && (
          <Animated.View style={[styles.tag, { opacity: toastV, backgroundColor: P.indigoSoft }]}>
            <Text style={[styles.tagText, { color: P.indigo }]}>{toast}</Text>
          </Animated.View>
        )}
      </View>

      <View style={styles.btnRow}>
        <Pressable
          onPress={() => answer(true)}
          disabled={disabled}
          accessibilityRole="button"
          style={({ pressed }) => [styles.btn, { backgroundColor: '#22C55E' }, disabled && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.96 }] }]}
        >
          <Text style={styles.btnText}>{t('ec.match')}</Text>
        </Pressable>
        <Pressable
          onPress={() => answer(false)}
          disabled={disabled}
          accessibilityRole="button"
          style={({ pressed }) => [styles.btn, styles.btnAlt, disabled && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.96 }], borderColor: '#22C55E', backgroundColor: '#EFFBF3' }]}
        >
          <Text style={styles.btnAltText}>{t('ec.noMatch')}</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  quit: { color: '#2F6BFF', fontSize: 15, fontWeight: '500' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  levelTxt: { fontSize: 14 },
  scoreTxt: { fontSize: 14, fontWeight: '800' },
  barTrack: { height: 12, backgroundColor: '#F3E9B8', borderRadius: 3, overflow: 'hidden', marginTop: 8 },
  barFill: { height: 12, borderRadius: 3 },
  timer: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 6 },
  timerText: { fontSize: 14, fontWeight: '600' },
  history: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 6 },
  slot: { width: 64, height: 72, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#EEF0F6', alignItems: 'center', justifyContent: 'center' },
  slotTarget: { borderColor: TEAL, backgroundColor: '#F1FBF8' },
  q: { fontSize: 22, fontWeight: '800', color: '#C9CEDC', height: 28 },
  ago: { fontSize: 10, color: '#98A2B3', marginTop: 4, letterSpacing: 0.3 },
  tag: { alignSelf: 'center', backgroundColor: '#DDF6F0', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, marginTop: 14 },
  tagText: { fontSize: 12, fontWeight: '700', color: '#0E9C84' },
  card: {
    width: 190, height: 220, borderRadius: 28, backgroundColor: '#fff', borderWidth: 2.5, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#0E9C84', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 4,
  },
  now: { fontSize: 12, color: '#98A2B3', fontWeight: '700', letterSpacing: 1, marginTop: 16 },
  msg: { fontSize: 15, fontWeight: '700', marginTop: 18, textAlign: 'center' },
  pts: { position: 'absolute', top: -6, flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5 },
  ptsText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  btnRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  btn: { flex: 1, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  btnAlt: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#E4E7F0' },
  btnAltText: { color: '#2F6BFF', fontSize: 17, fontWeight: '700' },
});
