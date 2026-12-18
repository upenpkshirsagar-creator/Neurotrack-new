import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, Screen, nativeDriver } from '../../components/ui';
import GameResults from '../../components/GameResults';
import { useConfirm } from '../../components/confirm';
import { buzz } from '../../components/haptics';
import { loadGameStats, recordSession } from '../../data/gameStats';
import { isRelaxed, timeScale } from '../../data/settings';
import { P } from '../pattern/palette';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

export const PAIRS_COLOR = '#0EA5E9';
const PICTURES = ['🎸', '🔭', '📷', '🚲', '☂️', '🍎', '🔑', '🎈', '⏰', '🎧', '🌻', '⚽'];
/** Cards, columns, preview seconds and play seconds per level. */
const LEVELS = [
  { pairs: 3, cols: 3, preview: 3, secs: 30 },
  { pairs: 6, cols: 3, preview: 5, secs: 60 },
  { pairs: 8, cols: 4, preview: 6, secs: 75 },
];
const TOTAL_PAIRS = LEVELS.reduce((s, l) => s + l.pairs, 0);
const GAP = 10;

type CardT = { id: number; pic: string };
type Phase = 'preview' | 'play' | 'cleared';
type Result = { score: number; pairs: number; moves: number; accuracy: number; delta: number | null; trend: number[] };

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function deal(pairs: number): CardT[] {
  const pics = shuffle(PICTURES).slice(0, pairs);
  return shuffle([...pics, ...pics]).map((pic, id) => ({ id, pic }));
}

/** One card: flips with a horizontal squash so the picture is never mirrored. */
function Card({ pic, up, state, size, onPress, disabled }: {
  pic: string; up: boolean; state: 'idle' | 'match' | 'miss'; size: number; onPress: () => void; disabled: boolean;
}) {
  const v = useRef(new Animated.Value(up ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: up ? 1 : 0, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver }).start();
  }, [up, v]);
  const scaleX = v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.02, 1] });
  const front = v.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [0, 0, 1, 1] });
  const back = v.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] });
  const border = state === 'match' ? '#22C55E' : state === 'miss' ? '#F04438' : '#E6EAF2';
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={up ? pic : 'Hidden card'}>
      <Animated.View style={{ width: size, height: size, transform: [{ scaleX }] }}>
        <Animated.View style={[styles.face, styles.back, { opacity: back, borderRadius: size * 0.18 }]}>
          <Text style={[styles.q, { fontSize: size * 0.42 }]}>?</Text>
        </Animated.View>
        <Animated.View style={[styles.face, styles.front, { opacity: front, borderColor: border, borderRadius: size * 0.18 }]}>
          <Text style={{ fontSize: size * 0.48 }}>{pic}</Text>
          {state === 'match' && <View style={styles.check}><Ionicons name="checkmark" size={12} color="#fff" /></View>}
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

export default function PairsGameScreen({ navigation }: RootProps<'PairsGame'>) {
  const { t } = useT();
  const ask = useConfirm();
  const { width, height } = useWindowDimensions();
  const [scale] = useState(timeScale);
  const [relaxed] = useState(isRelaxed);

  const [level, setLevel] = useState(0);
  const [cards, setCards] = useState<CardT[]>(() => deal(LEVELS[0].pairs));
  const [phase, setPhase] = useState<Phase>('preview');
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [miss, setMiss] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(LEVELS[0].secs * scale);
  const [peek, setPeek] = useState(LEVELS[0].preview * scale);
  const [msg, setMsg] = useState<{ text: string; color: string } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [runKey, setRunKey] = useState(0);

  const s = useRef({ score: 0, pairs: 0, moves: 0, busy: false, ended: false });
  const time = useRef(new Animated.Value(1)).current;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const cfg = LEVELS[level];
  const rows = Math.ceil((cfg.pairs * 2) / cfg.cols);
  const size = Math.floor(Math.min(
    (Math.min(width, 520) - 32 - GAP * (cfg.cols - 1)) / cfg.cols,
    (height - 300 - GAP * (rows - 1)) / rows,
    118,
  ));

  const finish = useCallback(async () => {
    if (s.current.ended) return;
    s.current.ended = true;
    timers.current.forEach(clearTimeout);
    const st = s.current;
    const accuracy = st.moves ? Math.round((st.pairs / st.moves) * 100) : 0;
    const stats = await loadGameStats();
    const prev = stats.pairs;
    const delta = prev && prev.last > 0 ? Math.round(((st.score - prev.last) / prev.last) * 100) : null;
    const trend = [...(prev?.recent ?? []), st.score].slice(-8);
    await recordSession('pairs', st.score);
    buzz.win();
    setResult({ score: st.score, pairs: st.pairs, moves: st.moves, accuracy, delta, trend });
  }, []);

  const nextLevel = useCallback(() => {
    if (level + 1 >= LEVELS.length) { finish(); return; }
    const l = level + 1;
    setLevel(l);
    setCards(deal(LEVELS[l].pairs));
    setOpen([]); setMatched([]); setMiss([]); setMsg(null);
    setPhase('preview');
  }, [level, finish]);

  // Preview: show every card, count down, then flip them over.
  useEffect(() => {
    if (phase !== 'preview' || result) return;
    const total = LEVELS[level].preview * scale;
    setPeek(total);
    setLeft(LEVELS[level].secs * scale);
    time.setValue(1);
    const start = Date.now();
    const id = setInterval(() => {
      const p = Math.max(0, Math.ceil(total - (Date.now() - start) / 1000));
      setPeek(p);
      if (p <= 0) { clearInterval(id); setPhase('play'); }
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, level, runKey]);

  // Play timer.
  useEffect(() => {
    if (phase !== 'play') return;
    const secs = LEVELS[level].secs * scale;
    time.setValue(1);
    const anim = Animated.timing(time, { toValue: 0, duration: secs * 1000, easing: Easing.linear, useNativeDriver: false });
    anim.start();
    const start = Date.now();
    const id = setInterval(() => {
      const l = Math.max(0, secs - Math.floor((Date.now() - start) / 1000));
      setLeft(l);
      if (l <= 0) {
        clearInterval(id);
        s.current.busy = true;
        setMsg({ text: t('pc.timeUp'), color: '#E5484D' });
        setPhase('cleared');
        buzz.bad();
        later(() => { s.current.busy = false; nextLevel(); }, 1400);
      }
    }, 250);
    return () => { clearInterval(id); anim.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, level, runKey]);

  const tap = (i: number) => {
    const st = s.current;
    if (phase !== 'play' || st.busy || open.includes(i) || matched.includes(i)) return;
    const o = [...open, i];
    setOpen(o);
    setMsg(null);
    if (o.length < 2) return;
    st.moves += 1;
    const [a, b] = o;
    if (cards[a].pic === cards[b].pic) {
      const m = [...matched, a, b];
      st.pairs += 1;
      st.score += 100 + level * 20;
      setScore(st.score);
      setMatched(m);
      setOpen([]);
      buzz.ok();
      setMsg({ text: t('pc.match'), color: '#16A34A' });
      if (m.length === cards.length) {
        const bonus = Math.round(left / scale) * 3;
        st.score += bonus;
        setScore(st.score);
        st.busy = true;
        setPhase('cleared');
        setMsg({ text: t('pc.levelDone', { n: level + 1 }), color: '#16A34A' });
        later(() => { st.busy = false; nextLevel(); }, 1300);
      }
    } else {
      st.busy = true;
      setMiss(o);
      buzz.bad();
      setMsg({ text: t('pc.miss'), color: '#E5484D' });
      later(() => { setOpen([]); setMiss([]); st.busy = false; }, 800);
    }
  };

  const quit = () => ask(
    { title: t('c.quitTitle'), message: t('c.quitMsg'), confirmText: t('c.quit'), cancelText: t('c.keepPlaying'), destructive: true },
    () => navigation.goBack(),
  );

  const restart = () => {
    timers.current.forEach(clearTimeout);
    s.current = { score: 0, pairs: 0, moves: 0, busy: false, ended: false };
    setLevel(0); setCards(deal(LEVELS[0].pairs)); setOpen([]); setMatched([]); setMiss([]);
    setScore(0); setMsg(null); setResult(null); setPhase('preview');
    setRunKey((r) => r + 1);
  };

  if (result) {
    const all = result.pairs === TOTAL_PAIRS;
    const stars = all && result.accuracy >= 60 ? 3 : result.pairs >= TOTAL_PAIRS * 0.7 ? 2 : 1;
    return (
      <GameResults
        stars={stars}
        title={stars === 3 ? t('pc.title1') : stars === 2 ? t('pc.title2') : t('pc.title3')}
        sub={t('pc.sub', { n: result.pairs, total: TOTAL_PAIRS })}
        score={result.score}
        delta={result.delta}
        stats={[
          { v: `${result.accuracy}%`, l: t('c.accuracy') },
          { v: `${result.pairs}/${TOTAL_PAIRS}`, l: t('pc.pairsL') },
          { v: String(result.moves), l: t('pc.moves') },
        ]}
        insight={result.accuracy >= 60 ? t('pc.insGood', { a: result.accuracy }) : t('pc.insLow', { a: result.accuracy })}
        trend={result.trend}
        onAgain={restart}
        onBack={() => navigation.navigate('Main', { screen: 'Test' })}
        onInsights={() => navigation.navigate('Main', { screen: 'Insights' })}
      />
    );
  }

  const previewing = phase === 'preview';
  const low = !relaxed && phase === 'play' && left <= 10;
  const found = matched.length / 2;

  return (
    <Screen edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header
        title={t('c.brainGame')}
        onBack={quit}
        right={<Pressable onPress={quit} hitSlop={10}><Text style={styles.quit}>{t('c.quitTest')}</Text></Pressable>}
      />
      <View style={styles.topRow}>
        <Text style={[styles.levelTxt, { color: P.ink }]}>
          {t('c.level', { n: level + 1 })}{'  •  '}
          <Text style={{ fontWeight: '700', color: PAIRS_COLOR }}>{t('pc.pairs', { n: found, total: cfg.pairs })}</Text>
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

      <View style={styles.tag}>
        <Text style={styles.tagText}>{previewing ? t('pc.memorise', { s: peek }) : t('pc.find')}</Text>
      </View>

      <View style={styles.boardWrap}>
        <View style={[styles.board, { width: cfg.cols * size + (cfg.cols - 1) * GAP }]}>
          {cards.map((c, i) => (
            <Card
              key={`${level}-${runKey}-${c.id}`}
              pic={c.pic}
              size={size}
              up={previewing || open.includes(i) || matched.includes(i)}
              state={matched.includes(i) ? 'match' : miss.includes(i) ? 'miss' : 'idle'}
              disabled={phase !== 'play'}
              onPress={() => tap(i)}
            />
          ))}
        </View>
      </View>

      <View style={styles.msgArea}>
        {msg && <Text style={[styles.msg, { color: msg.color }]}>{msg.text}</Text>}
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
  tag: { alignSelf: 'center', backgroundColor: '#E0F4FD', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, marginTop: 6 },
  tagText: { fontSize: 13, fontWeight: '700', color: '#0377A8' },
  boardWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  board: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  face: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  back: { backgroundColor: PAIRS_COLOR, borderWidth: 3, borderColor: '#38BDF8' },
  front: { backgroundColor: '#fff', borderWidth: 2.5, shadowColor: '#0B5C86', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  q: { color: 'rgba(255,255,255,0.9)', fontWeight: '800' },
  check: { position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#22C55E', alignItems: 'center', justifyContent: 'center' },
  msgArea: { height: 56, alignItems: 'center', justifyContent: 'center' },
  msg: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
});
