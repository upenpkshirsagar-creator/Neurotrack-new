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
import { makeOddRounds, OddRound } from './content';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';
import { timeScale } from '../../data/settings';

const BASE_SECS = 10;
const LAST_KEY = 'neurotrack:oddone:lastPerQ';
export const ODD_COLOR = '#E04F8B';

type Result = { score: number; correct: number; total: number; perQ: number; prev: number | null; bestStreak: number; delta: number | null; trend: number[] };

export default function OddOneOutGameScreen({ navigation }: RootProps<'OddOneOutGame'>) {
  const [Q_SECS] = useState(() => BASE_SECS * timeScale());
  const { t, lang } = useT();
  const ask = useConfirm();
  const [rounds, setRounds] = useState<OddRound[]>(() => makeOddRounds(lang));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const totals = useRef({ score: 0, correct: 0, ms: 0, streak: 0, bestStreak: 0 });
  const started = useRef(Date.now());
  const lock = useRef(-1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const time = useRef(new Animated.Value(1)).current;
  const cardsIn = useRef(new Animated.Value(0)).current;
  const fb = useRef(new Animated.Value(0)).current;
  const round = rounds[i];
  const answered = picked !== null || timedOut;

  const finish = useCallback(async () => {
    const s = totals.current;
    const perQ = Math.round(s.ms / rounds.length / 100) / 10;
    const [raw, stats] = await Promise.all([AsyncStorage.getItem(LAST_KEY), loadGameStats()]);
    const prev = raw != null ? Number(raw) : null;
    await AsyncStorage.setItem(LAST_KEY, String(perQ));
    const ps = stats.oddone;
    const delta = ps && ps.last > 0 ? Math.round(((s.score - ps.last) / ps.last) * 100) : null;
    const trend = [...(ps?.recent ?? []), s.score].slice(-8);
    await recordSession('oddone', s.score);
    buzz.win();
    setResult({ score: s.score, correct: s.correct, total: rounds.length, perQ, prev, bestStreak: s.bestStreak, delta, trend });
  }, [rounds.length]);

  // Each new puzzle: cards pop in and the timer bar starts.
  useEffect(() => {
    if (result) return;
    started.current = Date.now();
    cardsIn.setValue(0);
    Animated.timing(cardsIn, { toValue: 1, duration: 300, easing: Easing.out(Easing.back(1.4)), useNativeDriver: nativeDriver }).start();
    time.setValue(1);
    const anim = Animated.timing(time, { toValue: 0, duration: Q_SECS * 1000, easing: Easing.linear, useNativeDriver: false });
    anim.start(({ finished }) => { if (finished) onAnswer(null); });
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, result, rounds]);

  const advance = () => {
    timers.current.push(setTimeout(() => {
      if (i + 1 >= rounds.length) { finish(); return; }
      setPicked(null);
      setTimedOut(false);
      setI(i + 1);
    }, 1500));
  };

  const onAnswer = (k: number | null) => {
    if (answered || lock.current === i) return;
    lock.current = i;
    time.stopAnimation();
    const elapsed = Math.min(Q_SECS * 1000, Date.now() - started.current);
    const s = totals.current;
    s.ms += elapsed;
    if (k === null) setTimedOut(true);
    else setPicked(k);
    if (k === round.odd) {
      const pts = 100 + Math.round(50 * (1 - elapsed / (Q_SECS * 1000)));
      s.score += pts;
      s.correct += 1;
      s.streak += 1;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
      setScore(s.score);
      buzz.ok();
    } else {
      s.streak = 0;
      buzz.bad();
    }
    fb.setValue(0);
    Animated.spring(fb, { toValue: 1, speed: 14, bounciness: 8, useNativeDriver: nativeDriver }).start();
    advance();
  };

  const quit = () => ask(
    { title: t('c.quitTitle'), message: t('c.quitMsg'), confirmText: t('c.quit'), cancelText: t('c.keepPlaying'), destructive: true },
    () => navigation.goBack(),
  );

  const restart = () => {
    totals.current = { score: 0, correct: 0, ms: 0, streak: 0, bestStreak: 0 };
    setRounds(makeOddRounds(lang));
    lock.current = -1;
    setI(0); setPicked(null); setTimedOut(false); setScore(0); setResult(null);
  };

  if (result) {
    const ratio = result.correct / result.total;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
    const sec = result.perQ.toFixed(1);
    let insight = t('oo.insFirst', { s: sec });
    if (result.prev != null) {
      const d = Math.round((result.prev - result.perQ) * 10) / 10;
      insight = d > 0 ? t('oo.insBetter', { s: d.toFixed(1) }) : t('oo.insWorse', { s: sec });
    }
    return (
      <GameResults
        stars={stars}
        title={stars === 3 ? t('oo.title1') : stars === 2 ? t('oo.title2') : t('oo.title3')}
        sub={t('oo.sub', { n: result.correct, total: result.total })}
        score={result.score}
        delta={result.delta}
        stats={[
          { v: `${result.correct}/${result.total}`, l: t('oo.correct') },
          { v: `${sec}s`, l: t('oo.perQ') },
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

  const right = picked === round.odd;
  const fbText = !answered ? '' : timedOut ? t('oo.timeUp', { why: round.why }) : right ? t('oo.right', { why: round.why }) : t('oo.wrong', { why: round.why });

  return (
    <Screen edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header
        title={t('c.brainGame')}
        onBack={quit}
        right={<Pressable onPress={quit} hitSlop={10}><Text style={styles.quit}>{t('c.quitTest')}</Text></Pressable>}
      />
      <View style={styles.topRow}>
        <Text style={styles.round}>{t('oo.puzzle', { n: i + 1, total: rounds.length })}</Text>
        <Text style={styles.scoreTxt}>{t('c.score')} {score.toLocaleString('en-IN')}</Text>
      </View>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { width: time.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
      </View>

      <Text style={styles.q}>{t('oo.q')}</Text>

      <Animated.View style={[styles.grid, { opacity: cardsIn, transform: [{ scale: cardsIn.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }]}>
        {round.words.map((w, k) => {
          const isOdd = k === round.odd;
          const showOk = answered && isOdd;
          const showBad = picked === k && !isOdd;
          const dim = answered && !isOdd && picked !== k;
          return (
            <Pressable
              key={`${i}-${w}`}
              onPress={() => onAnswer(k)}
              disabled={answered}
              accessibilityRole="button"
              accessibilityLabel={w}
              style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.96 }] }, showOk && styles.cardOk, showBad && styles.cardBad, dim && { opacity: 0.55 }]}
            >
              <Text style={[styles.word, showOk && { color: '#0E9F63' }, showBad && { color: '#E5484D' }]} numberOfLines={1} adjustsFontSizeToFit>{w}</Text>
              {showOk && <View style={[styles.badge, { backgroundColor: '#13A889' }]}><Ionicons name="checkmark" size={13} color="#fff" /></View>}
              {showBad && <View style={[styles.badge, { backgroundColor: '#F04438' }]}><Ionicons name="close" size={13} color="#fff" /></View>}
            </Pressable>
          );
        })}
      </Animated.View>

      <View style={{ minHeight: 64, alignItems: 'center', justifyContent: 'center', marginTop: 18 }}>
        {answered && (
          <Animated.View style={[styles.banner, { backgroundColor: right ? '#E7F8EF' : '#FDECEB', transform: [{ scale: fb.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
            <Ionicons name={right ? 'checkmark-circle' : 'information-circle'} size={18} color={right ? '#0E9F63' : '#E5484D'} />
            <Text style={[styles.bannerText, { color: right ? '#0E9F63' : '#E5484D' }]}>{fbText}</Text>
          </Animated.View>
        )}
      </View>
    </Screen>
  );
}

const shadow = { shadowColor: '#3B2E8F', shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 } as const;

const styles = StyleSheet.create({
  quit: { color: '#2F6BFF', fontSize: 15, fontWeight: '500' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  round: { fontSize: 14, color: P.ink },
  scoreTxt: { fontSize: 14, fontWeight: '800', color: P.indigo },
  barTrack: { height: 10, backgroundColor: '#FBE3EE', borderRadius: 5, overflow: 'hidden', marginTop: 8 },
  barFill: { height: 10, borderRadius: 5, backgroundColor: ODD_COLOR },
  q: { fontSize: 22, fontWeight: '800', color: P.ink, textAlign: 'center', marginTop: 32, marginBottom: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center' },
  card: {
    ...shadow, width: '46%', height: 104, borderRadius: 22, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#ECEEF5',
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10,
  },
  cardOk: { backgroundColor: '#E6F8F2', borderColor: '#5CD3AE', borderWidth: 2 },
  cardBad: { backgroundColor: '#FFF1F1', borderColor: '#F97066', borderWidth: 2 },
  word: { fontSize: 22, fontWeight: '800', color: P.ink },
  badge: { position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, maxWidth: '100%' },
  bannerText: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
});
