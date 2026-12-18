import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Header, Screen, nativeDriver } from '../../components/ui';
import GameResults from '../../components/GameResults';
import LetterGrid, { Line, Pos } from '../../components/LetterGrid';
import { useConfirm } from '../../components/confirm';
import { buzz } from '../../components/haptics';
import { loadGameStats, recordSession } from '../../data/gameStats';
import { P } from '../pattern/palette';
import { makePuzzle, Puzzle, ROUNDS } from './words';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';
import { isRelaxed, timeScale } from '../../data/settings';

const BASE_SECS = 90;
const LAST_KEY = 'neurotrack:wordsearch:lastPerWord';
const COLORS = ['#FFC94D', '#7EE0C3', '#B9A8FF', '#8EC5FF', '#FFAFC5'];

type Found = { word: string; line: Line };
type Result = { score: number; found: number; total: number; cleared: number; perWord: number | null; prev: number | null; delta: number | null; trend: number[] };

const fresh = () => ({ score: 0, found: 0, total: 0, cleared: 0, wordMs: [] as number[] });

export default function WordSearchGameScreen({ navigation }: RootProps<'WordSearchGame'>) {
  const [ROUND_SECS] = useState(() => BASE_SECS * timeScale());
  const [relaxed] = useState(isRelaxed);
  const { t } = useT();
  const ask = useConfirm();
  const { width } = useWindowDimensions();
  const [round, setRound] = useState(0);
  const [puzzle, setPuzzle] = useState<Puzzle>(() => makePuzzle(ROUNDS[0]));
  const [found, setFound] = useState<Found[]>([]);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(ROUND_SECS);
  const [banner, setBanner] = useState<{ text: string; ok: boolean } | null>(null);
  const [locked, setLocked] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [key, setKey] = useState(0);
  const totals = useRef(fresh());
  const lastFind = useRef(0);
  const themes = useRef<string[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const time = useRef(new Animated.Value(1)).current;
  const boardIn = useRef(new Animated.Value(1)).current;
  const bannerV = useRef(new Animated.Value(0)).current;

  const cfg = ROUNDS[round];
  const cell = Math.min(58, Math.floor((width - 32 - 20) / cfg.size));

  const showBanner = (text: string, ok: boolean) => {
    setBanner({ text, ok });
    bannerV.setValue(0);
    Animated.spring(bannerV, { toValue: 1, speed: 14, bounciness: 8, useNativeDriver: nativeDriver }).start();
  };

  const finish = useCallback(async () => {
    const s = totals.current;
    const perWord = s.wordMs.length ? Math.round(s.wordMs.reduce((a, b) => a + b, 0) / s.wordMs.length / 100) / 10 : null;
    const [raw, stats] = await Promise.all([AsyncStorage.getItem(LAST_KEY), loadGameStats()]);
    const prev = raw != null ? Number(raw) : null;
    if (perWord != null) await AsyncStorage.setItem(LAST_KEY, String(perWord));
    const ps = stats.wordsearch;
    const delta = ps && ps.last > 0 ? Math.round(((s.score - ps.last) / ps.last) * 100) : null;
    const trend = [...(ps?.recent ?? []), s.score].slice(-8);
    await recordSession('wordsearch', s.score);
    buzz.win();
    setResult({ score: s.score, found: s.found, total: s.total, cleared: s.cleared, perWord, prev, delta, trend });
  }, []);

  const nextRound = useCallback(() => {
    totals.current.total += puzzle.words.length;
    const r = round + 1;
    if (r >= ROUNDS.length) {
      finish();
      return;
    }
    themes.current.push(puzzle.theme);
    Animated.timing(boardIn, { toValue: 0, duration: 180, useNativeDriver: nativeDriver }).start(() => {
      setRound(r);
      setPuzzle(makePuzzle(ROUNDS[r], themes.current));
      setFound([]);
      setBanner(null);
      setLocked(false);
      setKey((k) => k + 1);
      Animated.timing(boardIn, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
    });
  }, [round, puzzle, finish, boardIn]);

  // Round timer.
  useEffect(() => {
    if (result) return;
    lastFind.current = Date.now();
    time.setValue(1);
    Animated.timing(time, { toValue: 0, duration: ROUND_SECS * 1000, easing: Easing.linear, useNativeDriver: false }).start();
    const start = Date.now();
    setLeft(ROUND_SECS);
    let ended = false;
    const id = setInterval(() => {
      const l = Math.max(0, ROUND_SECS - Math.floor((Date.now() - start) / 1000));
      setLeft(l);
      if (l <= 0 && !ended) {
        ended = true;
        clearInterval(id);
        setLocked(true);
        buzz.bad();
        showBanner(t('ws.timeUp'), false);
        later(nextRound, 1300);
      }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, result]);

  const onSelect = (from: Pos, to: Pos, word: string) => {
    if (locked) return false;
    const rev = word.split('').reverse().join('');
    const hit = puzzle.words.find((w) => (w.word === word || w.word === rev) && !found.some((f) => f.word === w.word));
    if (!hit) {
      buzz.bad();
      showBanner(t('ws.notWord'), false);
      return false;
    }
    const now = Date.now();
    const s = totals.current;
    s.wordMs.push(now - lastFind.current);
    lastFind.current = now;
    const pts = hit.word.length * 10;
    s.score += pts;
    s.found += 1;
    const nf = [...found, { word: hit.word, line: { from, to, color: COLORS[found.length % COLORS.length] } }];
    setFound(nf);
    buzz.ok();
    if (nf.length === puzzle.words.length) {
      const bonus = Math.round(left / timeScale()) * 2;
      s.score += bonus;
      s.cleared += 1;
      setLocked(true);
      buzz.win();
      showBanner(t('ws.cleared', { n: bonus }), true);
      later(nextRound, 1300);
    } else {
      showBanner(t('ws.found', { w: hit.word, p: pts }), true);
    }
    setScore(s.score);
    return true;
  };

  const quit = () => ask(
    { title: t('c.quitTitle'), message: t('c.quitMsg'), confirmText: t('c.quit'), cancelText: t('c.keepPlaying'), destructive: true },
    () => navigation.goBack(),
  );

  const restart = () => {
    totals.current = fresh();
    themes.current = [];
    setResult(null); setRound(0); setPuzzle(makePuzzle(ROUNDS[0])); setFound([]); setScore(0); setBanner(null); setLocked(false);
    setKey((k) => k + 1);
  };

  if (result) {
    const ratio = result.total ? result.found / result.total : 0;
    const stars = ratio >= 0.95 ? 3 : ratio >= 0.6 ? 2 : 1;
    const s = result.perWord != null ? result.perWord.toFixed(1) : '–';
    let insight = t('ws.insFirst', { s });
    if (result.perWord != null && result.prev != null) {
      const d = Math.round((result.prev - result.perWord) * 10) / 10;
      insight = d > 0 ? t('ws.insBetter', { s: d.toFixed(1) }) : t('ws.insWorse', { s });
    }
    return (
      <GameResults
        stars={stars}
        title={stars === 3 ? t('ws.title1') : stars === 2 ? t('ws.title2') : t('ws.title3')}
        sub={t('ws.sub', { n: result.found, total: result.total })}
        score={result.score}
        delta={result.delta}
        stats={[
          { v: `${result.found}/${result.total}`, l: t('ws.words') },
          { v: result.perWord != null ? `${s}s` : '–', l: t('ws.perWord') },
          { v: `${result.cleared}/${ROUNDS.length}`, l: t('no.rounds') },
        ]}
        insight={insight}
        trend={result.trend}
        onAgain={restart}
        onBack={() => navigation.navigate('Main', { screen: 'Test' })}
        onInsights={() => navigation.navigate('Main', { screen: 'Insights' })}
      />
    );
  }

  const low = !relaxed && left <= 10;

  return (
    <Screen edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header
        title={t('c.brainGame')}
        onBack={quit}
        right={<Pressable onPress={quit} hitSlop={10}><Text style={styles.quit}>{t('c.quitTest')}</Text></Pressable>}
      />
      <View style={styles.topRow}>
        <Text style={[styles.round, { color: P.ink }]}>{t('c.round', { n: round + 1, total: ROUNDS.length })}</Text>
        <Text style={[styles.scoreTxt, { color: P.indigo }]}>{t('c.score')} {score.toLocaleString('en-IN')}</Text>
      </View>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { width: time.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: low ? '#F04438' : '#FFC700' }]} />
      </View>
      <View style={styles.timer}>
        <Ionicons name="time-outline" size={14} color={low ? '#F04438' : P.sub} />
        <Text style={[styles.timerText, { color: low ? '#F04438' : P.ink }]}> {left}s</Text>
      </View>

      <View style={styles.themeRow}>
        <View style={styles.themePill}>
          <Ionicons name="pricetag" size={12} color="#1D6FF2" />
          <Text style={styles.themeText}> {t('ws.theme', { name: t(`ws.th.${puzzle.theme}`) })}</Text>
        </View>
        <Text style={styles.count}>{found.length}/{puzzle.words.length}</Text>
      </View>

      <View style={styles.chips}>
        {puzzle.words.map((w) => {
          const f = found.find((x) => x.word === w.word);
          return (
            <View key={w.word} style={[styles.chip, f && { backgroundColor: f.line.color }]}>
              <Text style={[styles.chipText, f && styles.chipDone]}>{w.word}</Text>
            </View>
          );
        })}
      </View>

      <View style={{ minHeight: 36, alignItems: 'center', justifyContent: 'center' }}>
        {banner && (
          <Animated.View style={[styles.banner, { backgroundColor: banner.ok ? '#E7F8EF' : '#FDECEB', transform: [{ scale: bannerV.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
            <Text style={[styles.bannerText, { color: banner.ok ? '#0E9F63' : '#E5484D' }]}>{banner.text}</Text>
          </Animated.View>
        )}
      </View>

      <Animated.View style={[styles.board, { opacity: boardIn, transform: [{ scale: boardIn.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }]}>
        <LetterGrid key={key} rows={puzzle.rows} cell={cell} found={found.map((f) => f.line)} onSelect={onSelect} disabled={locked} />
      </Animated.View>
      <Text style={styles.hint}>{t('tut.ws.1')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  quit: { color: '#2F6BFF', fontSize: 15, fontWeight: '500' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  round: { fontSize: 14 },
  scoreTxt: { fontSize: 14, fontWeight: '800' },
  barTrack: { height: 12, backgroundColor: '#F3E9B8', borderRadius: 3, overflow: 'hidden', marginTop: 8 },
  barFill: { height: 12, borderRadius: 3 },
  timer: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 6 },
  timerText: { fontSize: 14, fontWeight: '600' },
  themeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  themePill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E6EEFF', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  themeText: { color: '#1D6FF2', fontSize: 13, fontWeight: '700' },
  count: { fontSize: 14, fontWeight: '800', color: P.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { backgroundColor: '#DCE3EF', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 7 },
  chipText: { fontSize: 14, fontWeight: '800', color: '#141A3A', letterSpacing: 1 },
  chipDone: { textDecorationLine: 'line-through' },
  banner: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6 },
  bannerText: { fontSize: 13, fontWeight: '700' },
  board: {
    alignSelf: 'center', backgroundColor: '#fff', borderRadius: 20, padding: 10, marginTop: 4,
    shadowColor: '#3B2E8F', shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  hint: { textAlign: 'center', color: P.sub, fontSize: 13, marginTop: 14 },
});
