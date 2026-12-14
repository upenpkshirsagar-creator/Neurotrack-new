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
import { isCorrect, makeSentenceRounds, SentenceRound } from './content';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

const LAST_KEY = 'neurotrack:sentence:lastPerS';
export const SENTENCE_COLOR = '#2F9E62';
const MAX_TRIES = 2;
const BANNER: Record<Status, [string, string]> = { build: ['#E7F8EF', '#0E9F63'], ok: ['#E7F8EF', '#0E9F63'], bad: ['#FDECEB', '#E5484D'], reveal: ['#EAF1FF', '#2F6BFF'] };

type Status = 'build' | 'ok' | 'bad' | 'reveal';
type Result = { score: number; first: number; total: number; perS: number; prev: number | null; delta: number | null; trend: number[] };

export default function SentenceGameScreen({ navigation }: RootProps<'SentenceGame'>) {
  const { t, lang } = useT();
  const ask = useConfirm();
  const [rounds, setRounds] = useState<SentenceRound[]>(() => makeSentenceRounds(lang));
  const [i, setI] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]);
  const [status, setStatus] = useState<Status>('build');
  const [tries, setTries] = useState(0);
  const [score, setScore] = useState(0);
  const [banner, setBanner] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const totals = useRef({ score: 0, first: 0, ms: 0 });
  const started = useRef(Date.now());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const enter = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const bannerV = useRef(new Animated.Value(0)).current;
  const round = rounds[i];
  const words = round.tiles;
  const built = placed.map((k) => words[k]);

  useEffect(() => {
    if (result) return;
    started.current = Date.now();
    enter.setValue(0);
    Animated.timing(enter, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
  }, [i, result, rounds, enter]);

  const showBanner = (text: string) => {
    setBanner(text);
    bannerV.setValue(0);
    Animated.spring(bannerV, { toValue: 1, speed: 14, bounciness: 8, useNativeDriver: nativeDriver }).start();
  };

  const finish = useCallback(async () => {
    const s = totals.current;
    const perS = Math.round(s.ms / rounds.length / 100) / 10;
    const [raw, stats] = await Promise.all([AsyncStorage.getItem(LAST_KEY), loadGameStats()]);
    const prev = raw != null ? Number(raw) : null;
    await AsyncStorage.setItem(LAST_KEY, String(perS));
    const ps = stats.sentence;
    const delta = ps && ps.last > 0 ? Math.round(((s.score - ps.last) / ps.last) * 100) : null;
    const trend = [...(ps?.recent ?? []), s.score].slice(-8);
    await recordSession('sentence', s.score);
    buzz.win();
    setResult({ score: s.score, first: s.first, total: rounds.length, perS, prev, delta, trend });
  }, [rounds.length]);

  const next = (delay: number) => later(() => {
    if (i + 1 >= rounds.length) { finish(); return; }
    setI(i + 1); setPlaced([]); setStatus('build'); setTries(0); setBanner(null);
  }, delay);

  const check = (order: number[]) => {
    const got = order.map((k) => words[k]);
    const elapsed = Date.now() - started.current;
    if (isCorrect(round.answer, got)) {
      const s = totals.current;
      const n = round.answer.words.length;
      const base = n * 20 + Math.max(0, 60 - Math.round(elapsed / 1000)) * 2;
      const pts = tries === 0 ? base : Math.round(base / 2);
      s.score += pts;
      s.ms += elapsed;
      if (tries === 0) s.first += 1;
      setScore(s.score);
      setStatus('ok');
      buzz.ok();
      showBanner(t('sb.right', { p: pts }));
      next(1300);
      return;
    }
    buzz.bad();
    Animated.sequence([10, -10, 6, -6, 0].map((x) => Animated.timing(shake, { toValue: x, duration: 55, useNativeDriver: nativeDriver }))).start();
    const nt = tries + 1;
    setTries(nt);
    if (nt >= MAX_TRIES) {
      totals.current.ms += elapsed;
      setStatus('reveal');
      showBanner(t('sb.reveal'));
      next(2600);
    } else {
      setStatus('bad');
      showBanner(t('sb.wrong'));
      later(() => { setPlaced([]); setStatus('build'); }, 900);
    }
  };

  const place = (k: number) => {
    if (status !== 'build' || placed.includes(k)) return;
    buzz.ok();
    const np = [...placed, k];
    setPlaced(np);
    if (np.length === words.length) later(() => check(np), 250);
  };
  const unplace = (k: number) => {
    if (status !== 'build') return;
    setPlaced(placed.filter((x) => x !== k));
  };

  const quit = () => ask(
    { title: t('c.quitTitle'), message: t('c.quitMsg'), confirmText: t('c.quit'), cancelText: t('c.keepPlaying'), destructive: true },
    () => navigation.goBack(),
  );

  const restart = () => {
    totals.current = { score: 0, first: 0, ms: 0 };
    setRounds(makeSentenceRounds(lang));
    setI(0); setPlaced([]); setStatus('build'); setTries(0); setScore(0); setBanner(null); setResult(null);
  };

  if (result) {
    const ratio = result.first / result.total;
    const stars = ratio >= 0.85 ? 3 : ratio >= 0.5 ? 2 : 1;
    const sec = result.perS.toFixed(1);
    let insight = t('sb.insFirst', { s: sec });
    if (result.prev != null) {
      const d = Math.round((result.prev - result.perS) * 10) / 10;
      insight = d > 0 ? t('sb.insBetter', { s: d.toFixed(1) }) : t('sb.insWorse', { s: sec });
    }
    return (
      <GameResults
        stars={stars}
        title={stars === 3 ? t('sb.title1') : stars === 2 ? t('sb.title2') : t('sb.title3')}
        sub={t('sb.sub', { n: result.first, total: result.total })}
        score={result.score}
        delta={result.delta}
        stats={[
          { v: `${result.first}/${result.total}`, l: t('sb.firstTry') },
          { v: `${sec}s`, l: t('sb.perS') },
          { v: String(result.total), l: t('sb.sentences') },
        ]}
        insight={insight}
        trend={result.trend}
        onAgain={restart}
        onBack={() => navigation.navigate('Main', { screen: 'Test' })}
        onInsights={() => navigation.navigate('Main', { screen: 'Insights' })}
      />
    );
  }

  const shown = status === 'reveal' ? round.answer.words : built;
  const tone = status === 'ok' ? 'ok' : status === 'bad' ? 'bad' : null;

  return (
    <Screen edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header
        title={t('c.brainGame')}
        onBack={quit}
        right={<Pressable onPress={quit} hitSlop={10}><Text style={styles.quit}>{t('c.quitTest')}</Text></Pressable>}
      />
      <View style={styles.topRow}>
        <Text style={styles.round}>{t('sb.count', { n: i + 1, total: rounds.length })}</Text>
        <Text style={styles.scoreTxt}>{t('c.score')} {score.toLocaleString('en-IN')}</Text>
      </View>
      <View style={styles.dots}>
        {rounds.map((_, k) => <View key={k} style={[styles.dot, k < i && styles.dotDone, k === i && styles.dotNow]} />)}
      </View>

      <Text style={styles.q}>{t('sb.prompt')}</Text>

      <Animated.View style={{ opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
        <Animated.View
          style={[styles.answer, tone === 'ok' && styles.answerOk, tone === 'bad' && styles.answerBad, { transform: [{ translateX: shake }] }]}
        >
          {shown.length === 0 ? (
            <Text style={styles.placeholder}>{t('sb.empty')}</Text>
          ) : shown.map((w, k) => (
            <Pressable
              key={`a-${k}-${w}`}
              onPress={() => status === 'build' && unplace(placed[k])}
              accessibilityRole="button"
              accessibilityLabel={w}
              style={({ pressed }) => [styles.placed, tone === 'ok' && { backgroundColor: '#DDF5E8' }, tone === 'bad' && { backgroundColor: '#FFE1E1' }, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.placedText}>{w}</Text>
            </Pressable>
          ))}
          {status === 'ok' && <View style={styles.okBadge}><Ionicons name="checkmark" size={14} color="#fff" /></View>}
        </Animated.View>

        <View style={styles.bank}>
          {words.map((w, k) => {
            const used = placed.includes(k);
            return (
              <Pressable
                key={`b-${i}-${k}`}
                onPress={() => place(k)}
                disabled={used || status !== 'build'}
                accessibilityRole="button"
                accessibilityLabel={w}
                style={({ pressed }) => [styles.tile, used && styles.tileUsed, pressed && { transform: [{ scale: 0.95 }] }]}
              >
                <Text style={[styles.tileText, used && { color: 'transparent' }]}>{w}</Text>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>

      <View style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 16 }}>
        {banner ? (
          <Animated.View style={[styles.banner, { backgroundColor: BANNER[status][0], transform: [{ scale: bannerV.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
            <Text style={[styles.bannerText, { color: BANNER[status][1] }]}>{banner}</Text>
          </Animated.View>
        ) : (
          <Text style={styles.hint}>{t('sb.hintUndo')}</Text>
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
  dots: { flexDirection: 'row', gap: 6, marginTop: 10 },
  dot: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#DCE7E0' },
  dotDone: { backgroundColor: SENTENCE_COLOR },
  dotNow: { backgroundColor: '#8FD3AE' },
  q: { fontSize: 22, fontWeight: '800', color: P.ink, textAlign: 'center', marginTop: 28, marginBottom: 18 },
  answer: {
    ...shadow, minHeight: 120, borderRadius: 22, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#ECEEF5', borderStyle: 'dashed',
    padding: 14, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', gap: 8,
  },
  answerOk: { borderColor: '#5CD3AE', borderStyle: 'solid', backgroundColor: '#F3FCF7' },
  answerBad: { borderColor: '#F97066', borderStyle: 'solid', backgroundColor: '#FFF7F7' },
  placeholder: { color: '#98A2B3', fontSize: 15, alignSelf: 'center', marginTop: 30, width: '100%', textAlign: 'center' },
  placed: { backgroundColor: '#E8F0FF', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  placedText: { fontSize: 18, fontWeight: '700', color: P.ink },
  okBadge: { position: 'absolute', top: -8, right: -8, width: 26, height: 26, borderRadius: 13, backgroundColor: '#13A889', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  bank: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 26 },
  tile: { ...shadow, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1.5, borderColor: '#E4E7F0', paddingHorizontal: 18, paddingVertical: 13 },
  tileUsed: { backgroundColor: '#EEF1F6', borderColor: '#EEF1F6', shadowOpacity: 0, elevation: 0 },
  tileText: { fontSize: 18, fontWeight: '700', color: P.ink },
  banner: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8 },
  bannerText: { fontSize: 15, fontWeight: '700' },
  hint: { color: P.sub, fontSize: 13 },
});
