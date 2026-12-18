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
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';
import { isRelaxed, timeScale } from '../../data/settings';

type Level = { dir: 'asc' | 'desc'; count: number; min: number; max: number; near?: boolean; shuffle?: boolean };
const LEVELS: Level[] = [
  { dir: 'asc', count: 9, min: 1, max: 50 },
  { dir: 'desc', count: 9, min: 1, max: 99 },
  { dir: 'asc', count: 16, min: 1, max: 99 },
  { dir: 'desc', count: 16, min: 1, max: 99 },
  { dir: 'asc', count: 16, min: 100, max: 999, near: true },
  { dir: 'desc', count: 16, min: 100, max: 999, near: true, shuffle: true },
];
const BASE_SECS = 30;
const LAST_TILE_KEY = 'neurotrack:numberorder:lastTile';

type Tile = { id: number; v: number };
type Result = { score: number; cleared: number; accuracy: number; perTile: number | null; delta: number | null; prevTile: number | null; trend: number[] };

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

function makeTiles(l: Level): Tile[] {
  let min = l.min;
  let max = l.max;
  if (l.near) {
    // Numbers close together are harder to order at a glance.
    min = l.min + Math.floor(Math.random() * (l.max - l.min - 160));
    max = min + 160;
  }
  const set = new Set<number>();
  while (set.size < l.count) set.add(min + Math.floor(Math.random() * (max - min + 1)));
  return shuffle([...set]).map((v, id) => ({ id, v }));
}

const freshTotals = () => ({ score: 0, taps: 0, wrong: 0, cleared: 0, tileMs: [] as number[], start: Date.now() });

export default function NumberOrderGameScreen({ navigation }: RootProps<'NumberOrderGame'>) {
  const [ROUND_SECS] = useState(() => BASE_SECS * timeScale());
  const [relaxed] = useState(isRelaxed);
  const { t } = useT();
  const ask = useConfirm();
  const [round, setRound] = useState(0);
  const [tiles, setTiles] = useState<Tile[]>(() => makeTiles(LEVELS[0]));
  const [done, setDone] = useState<number[]>([]);
  const [bad, setBad] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(ROUND_SECS);
  const [banner, setBanner] = useState<{ text: string; ok: boolean } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [key, setKey] = useState(0);
  const totals = useRef(freshTotals());
  const lastTap = useRef(Date.now());
  const locked = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const time = useRef(new Animated.Value(1)).current;
  const gridIn = useRef(new Animated.Value(1)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const bannerV = useRef(new Animated.Value(0)).current;

  const level = LEVELS[round];
  const order = [...tiles].sort((a, b) => (level.dir === 'asc' ? a.v - b.v : b.v - a.v));
  const next = order.find((x) => !done.includes(x.id));
  const cols = level.count === 9 ? 3 : 4;

  const finish = useCallback(async () => {
    const s = totals.current;
    const perTile = s.tileMs.length ? Math.round((s.tileMs.reduce((a, b) => a + b, 0) / s.tileMs.length / 1000) * 100) / 100 : null;
    const accuracy = s.taps ? Math.round(((s.taps - s.wrong) / s.taps) * 100) : 0;
    const [raw, stats] = await Promise.all([AsyncStorage.getItem(LAST_TILE_KEY), loadGameStats()]);
    const prevTile = raw != null ? Number(raw) : null;
    if (perTile != null) await AsyncStorage.setItem(LAST_TILE_KEY, String(perTile));
    const prev = stats.numberorder;
    const delta = prev && prev.last > 0 ? Math.round(((s.score - prev.last) / prev.last) * 100) : null;
    const trend = [...(prev?.recent ?? []), s.score].slice(-8);
    await recordSession('numberorder', s.score);
    setResult({ score: s.score, cleared: s.cleared, accuracy, perTile, delta, prevTile, trend });
    buzz.win();
  }, []);

  const showBanner = (text: string, ok: boolean) => {
    setBanner({ text, ok });
    bannerV.setValue(0);
    Animated.spring(bannerV, { toValue: 1, useNativeDriver: nativeDriver, speed: 14, bounciness: 8 }).start();
  };

  const nextRound = useCallback(() => {
    const r = round + 1;
    if (r >= LEVELS.length) {
      finish();
      return;
    }
    Animated.timing(gridIn, { toValue: 0, duration: 160, useNativeDriver: nativeDriver }).start(() => {
      setRound(r);
      setTiles(makeTiles(LEVELS[r]));
      setDone([]);
      setBad(null);
      setBanner(null);
      setKey((k) => k + 1);
      locked.current = false;
      Animated.timing(gridIn, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
    });
  }, [round, finish, gridIn]);

  // Round timer.
  useEffect(() => {
    if (result) return;
    lastTap.current = Date.now();
    time.setValue(1);
    Animated.timing(time, { toValue: 0, duration: ROUND_SECS * 1000, easing: Easing.linear, useNativeDriver: false }).start();
    const start = Date.now();
    setLeft(ROUND_SECS);
    const id = setInterval(() => {
      const l = Math.max(0, ROUND_SECS - Math.floor((Date.now() - start) / 1000));
      setLeft(l);
      if (l <= 0) {
        clearInterval(id);
        if (!locked.current) {
          locked.current = true;
          buzz.bad();
          showBanner(t('no.timeUp'), false);
          later(nextRound, 1100);
        }
      }
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, result]);

  const tap = (tile: Tile) => {
    if (locked.current || done.includes(tile.id) || !next) return;
    const s = totals.current;
    s.taps += 1;
    if (tile.id !== next.id) {
      s.wrong += 1;
      setBad(tile.id);
      buzz.bad();
      Animated.sequence([8, -8, 5, -5, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 50, useNativeDriver: nativeDriver }))).start();
      showBanner(t('no.notX', { n: tile.v, hint: level.dir === 'asc' ? t('no.findLow') : t('no.findHigh') }), false);
      later(() => setBad(null), 900);
      return;
    }
    const now = Date.now();
    s.tileMs.push(now - lastTap.current);
    lastTap.current = now;
    s.score += 10;
    buzz.ok();
    const nd = [...done, tile.id];
    setDone(nd);
    setBanner(null);
    if (level.shuffle && nd.length < tiles.length) {
      setTiles((ts) => shuffle(ts));
    }
    if (nd.length === tiles.length) {
      locked.current = true;
      const bonus = Math.round(left / timeScale()) * 3;
      s.score += bonus;
      s.cleared += 1;
      buzz.win();
      showBanner(t('no.cleared', { n: bonus }), true);
      later(nextRound, 1000);
    }
    setScore(s.score);
  };

  const quit = () => ask(
    { title: t('c.quitTitle'), message: t('c.quitMsg'), confirmText: t('c.quit'), cancelText: t('c.keepPlaying'), destructive: true },
    () => navigation.goBack(),
  );

  const restart = () => {
    totals.current = freshTotals();
    locked.current = false;
    setResult(null); setRound(0); setTiles(makeTiles(LEVELS[0])); setDone([]); setBad(null); setScore(0); setBanner(null);
    setKey((k) => k + 1);
  };

  if (result) {
    const stars = result.cleared === LEVELS.length && result.accuracy >= 90 ? 3 : result.cleared >= 3 ? 2 : 1;
    const s = result.perTile != null ? result.perTile.toFixed(2) : '–';
    let insight = t('no.insFirst', { s });
    if (result.perTile != null && result.prevTile != null) {
      const d = Math.round((result.prevTile - result.perTile) * 100) / 100;
      insight = d > 0 ? t('no.insBetter', { s: d.toFixed(2) }) : t('no.insWorse', { s });
    }
    return (
      <GameResults
        stars={stars}
        title={result.cleared === LEVELS.length ? t('no.title1') : result.cleared >= 3 ? t('no.title2') : t('no.title3')}
        sub={t('no.sub', { n: result.cleared })}
        score={result.score}
        delta={result.delta}
        stats={[
          { v: `${result.accuracy}%`, l: t('c.accuracy') },
          { v: result.perTile != null ? `${s}s` : '–', l: t('no.perTile') },
          { v: `${result.cleared}/${LEVELS.length}`, l: t('no.rounds') },
        ]}
        insight={insight}
        trend={result.trend}
        onAgain={restart}
        onBack={() => navigation.navigate('Main', { screen: 'Test' })}
        onInsights={() => navigation.navigate('Main', { screen: 'Insights' })}
      />
    );
  }

  const asc = level.dir === 'asc';
  const low = !relaxed && left <= 5;

  return (
    <Screen edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header
        title={t('c.brainGame')}
        onBack={quit}
        right={<Pressable onPress={quit} hitSlop={10}><Text style={styles.quit}>{t('c.quitTest')}</Text></Pressable>}
      />
      <View style={styles.topRow}>
        <Text style={[styles.round, { color: P.ink }]}>{t('c.round', { n: round + 1, total: LEVELS.length })}</Text>
        <Text style={[styles.scoreTxt, { color: P.indigo }]}>{t('c.score')} {score.toLocaleString('en-IN')}</Text>
      </View>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { width: time.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: low ? '#F04438' : '#FFC700' }]} />
      </View>
      <View style={styles.timer}>
        <Ionicons name="time-outline" size={14} color={low ? '#F04438' : P.sub} />
        <Text style={[styles.timerText, { color: low ? '#F04438' : P.ink }]}> {left}s</Text>
      </View>

      <View style={styles.instr}>
        <View style={[styles.arrow, { backgroundColor: asc ? '#2F6BFF' : '#FF8A3D' }]}>
          <Ionicons name={asc ? 'arrow-up' : 'arrow-down'} size={24} color="#fff" />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.instrTop}>{asc ? t('no.ascSub') : t('no.descSub')}</Text>
          <Text style={styles.instrMain}>{asc ? t('no.asc') : t('no.desc2')}</Text>
        </View>
      </View>

      <View style={{ minHeight: 40, alignItems: 'center', justifyContent: 'center', marginTop: 10 }}>
        {banner ? (
          <Animated.View style={[styles.chip, { backgroundColor: banner.ok ? '#E7F8EF' : '#FDECEB', transform: [{ scale: bannerV.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
            <Text style={[styles.chipText, { color: banner.ok ? '#0E9F63' : '#E5484D' }]}>{banner.text}</Text>
          </Animated.View>
        ) : level.shuffle ? (
          <View style={[styles.chip, { backgroundColor: '#FFEDE0' }]}><Text style={[styles.chipText, { color: '#F07A2B' }]}>{t('no.shuffle')}</Text></View>
        ) : (
          <View style={[styles.chip, { backgroundColor: '#E6EBFF' }]}><Text style={[styles.chipText, { color: '#2F6BFF' }]}>{asc ? t('no.findLow') : t('no.findHigh')}</Text></View>
        )}
      </View>

      <Animated.View style={[styles.grid, { opacity: gridIn, transform: [{ translateX: shake }, { scale: gridIn.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }]}>
        {tiles.map((tile) => {
          const ok = done.includes(tile.id);
          const wrong = bad === tile.id;
          return (
            <View key={`${key}-${tile.id}`} style={{ width: `${100 / cols}%`, padding: 5 }}>
              <Pressable
                onPress={() => tap(tile)}
                style={({ pressed }) => [styles.tile, ok && styles.tileOk, wrong && styles.tileBad, pressed && !ok && { transform: [{ scale: 0.95 }] }]}
                accessibilityLabel={String(tile.v)}
              >
                <Text style={[styles.tileText, { fontSize: tile.v >= 100 ? (cols === 4 ? 22 : 26) : 30 }, ok && { color: '#13A889' }]}>{tile.v}</Text>
                {ok && <View style={styles.check}><Ionicons name="checkmark" size={11} color="#fff" /></View>}
              </Pressable>
            </View>
          );
        })}
      </Animated.View>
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
  instr: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, padding: 14, marginTop: 12, borderWidth: 1, borderColor: '#E9ECF5' },
  arrow: { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  instrTop: { fontSize: 14, color: '#344054' },
  instrMain: { fontSize: 17, fontWeight: '700', color: '#141A3A', marginTop: 4 },
  chip: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6 },
  chipText: { fontSize: 13, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, marginHorizontal: -5 },
  tile: {
    aspectRatio: 1, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#ECEEF5',
    shadowColor: '#3B2E8F', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  tileOk: { backgroundColor: '#E6F8F2', borderColor: '#A6E6D2' },
  tileBad: { backgroundColor: '#FFF1F1', borderColor: '#F97066', borderWidth: 2 },
  tileText: { fontSize: 30, fontWeight: '800', color: '#141A3A' },
  check: { position: 'absolute', top: -5, right: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: '#13A889', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
});
