import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import GameIcon from '../GameIcon';
import BrainBadge from '../BrainBadge';
import LetterGrid, { Line, Pos } from '../LetterGrid';
import { Button, nativeDriver } from '../ui';
import { buzz } from '../haptics';
import { GAMES } from '../../data/games';
import { TutorialId } from '../../data/tutorial';
import { P } from '../../screens/pattern/palette';
import { INK as INKS } from '../../screens/colorclash/colors';
import { useT, Lang } from '../../i18n';
import { ODD_EASY, ODD_MEDIUM, SENTENCES } from '../../screens/language/content';

const BG = '#EEF2FA';
const INK = '#141A3A';
const FOUND = ['#FFC94D', '#7EE0C3', '#B9A8FF', '#8EC5FF'];

type Cell = { label?: string; emoji?: string };
type TapStep = {
  kind: 'tap'; text: string; cols: number; cells: Cell[]; targets: number[]; anyOrder?: boolean;
  flash?: number[]; flashCells?: Cell[]; flashText?: string;
  /** Memory-pairs style: cells are shown during the flash, then hidden until tapped correctly. */
  faceDown?: boolean;
  /** Wide word tiles instead of square ones. */
  tile?: { w: number; h: number; font: number };
};
type ChoiceStep = { kind: 'choice'; text: string; above?: React.ReactNode; card: React.ReactNode; options: { label: string; dot?: string }[]; answer: number };
type DragStep = { kind: 'drag'; text: string; rows: string[]; words: string[]; target: string; from: Pos; to: Pos; preFound?: { word: string; from: Pos; to: Pos }[] };
type Step = TapStep | ChoiceStep | DragStep;

// ---------- Content ----------

function WordCard({ word, color }: { word: string; color: string }) {
  return (
    <View style={styles.bigCard}>
      <Text style={{ fontSize: 40, fontWeight: '800', color, letterSpacing: 1 }}>{word}</Text>
    </View>
  );
}

function EchoCard({ icon, color }: { icon: React.ComponentProps<typeof Ionicons>['name']; color: string }) {
  return (
    <View style={[styles.bigCard, { width: 150, height: 170 }]}>
      <Ionicons name={icon} size={72} color={color} />
      <Text style={styles.now}>NOW</Text>
    </View>
  );
}

function EchoHistory({ icon, color, label }: { icon: React.ComponentProps<typeof Ionicons>['name']; color: string; label: string }) {
  return (
    <View style={styles.slot}>
      <Ionicons name={icon} size={24} color={color} />
      <Text style={styles.ago}>{label}</Text>
    </View>
  );
}

function stepsFor(id: TutorialId, t: (k: string, v?: Record<string, string | number>) => string, lang: Lang): Step[] {
  switch (id) {
    case 'pattern':
      return [{
        kind: 'tap', cols: 3, cells: Array(9).fill({}), flash: [1, 5, 6], targets: [1, 5, 6], anyOrder: true,
        flashText: t('tut.pt.watch'), text: t('tut.pt.tap'),
      }];
    case 'colorclash':
      return [
        { kind: 'choice', text: t('tut.cc.1'), card: <WordCard word="RED" color={INKS.blue} />, options: [{ label: 'Red', dot: INKS.red }, { label: 'Blue', dot: INKS.blue }], answer: 1 },
        { kind: 'choice', text: t('tut.cc.2'), card: <WordCard word="GREEN" color={INKS.yellow} />, options: [{ label: 'Green', dot: INKS.green }, { label: 'Yellow', dot: INKS.yellow }], answer: 1 },
      ];
    case 'numberorder':
      return [
        { kind: 'tap', cols: 2, cells: [{ label: '7' }, { label: '2' }, { label: '9' }, { label: '4' }], targets: [1, 3, 0, 2], text: t('tut.no.1') },
        { kind: 'tap', cols: 2, cells: [{ label: '15' }, { label: '8' }, { label: '21' }, { label: '3' }], targets: [2, 0, 1, 3], text: t('tut.no.2') },
      ];
    case 'echo':
      return [
        { kind: 'choice', text: t('tut.ec.1'), above: <EchoHistory icon="star" color="#F5B400" label="1 AGO" />, card: <EchoCard icon="star" color="#F5B400" />, options: [{ label: t('ec.match') }, { label: t('ec.noMatch') }], answer: 0 },
        { kind: 'choice', text: t('tut.ec.2'), above: <EchoHistory icon="star" color="#F5B400" label="1 AGO" />, card: <EchoCard icon="heart" color="#F0507A" />, options: [{ label: t('ec.match') }, { label: t('ec.noMatch') }], answer: 1 },
      ];
    case 'memorytest':
      return [{
        kind: 'tap', cols: 3,
        flashCells: [{ emoji: '🍎' }, { emoji: '🔑' }, { emoji: '☂️' }],
        flash: [0, 1, 2],
        cells: [{ emoji: '🎸' }, { emoji: '🔑' }, { emoji: '🚲' }, { emoji: '☂️' }, { emoji: '🍌' }, { emoji: '🍎' }],
        targets: [1, 3, 5], anyOrder: true,
        flashText: t('tut.mt.watch'), text: t('tut.mt.tap'),
      }];
    case 'pairs':
      return [{
        kind: 'tap', cols: 3, faceDown: true, flash: [0, 1, 2, 3, 4, 5],
        cells: [{ emoji: '🎸' }, { emoji: '🔭' }, { emoji: '📷' }, { emoji: '📷' }, { emoji: '🔭' }, { emoji: '🎸' }],
        targets: [0, 5, 2, 3],
        flashText: t('tut.pc.watch'), text: t('tut.pc.tap'),
      }];
    case 'wordsearch':
      return [
        { kind: 'drag', text: t('tut.ws.1'), rows: ['QSPLK', 'BUCAT', 'MNERO', 'APWDH', 'PYGIE'], words: ['CAT', 'SUN', 'MAP'], target: 'CAT', from: [1, 2], to: [1, 4] },
        { kind: 'drag', text: t('tut.ws.2'), rows: ['QSPLK', 'BUCAT', 'MNERO', 'APWDH', 'PYGIE'], words: ['CAT', 'SUN', 'MAP'], target: 'SUN', from: [0, 1], to: [2, 1], preFound: [{ word: 'CAT', from: [1, 2], to: [1, 4] }] },
      ];
    case 'oddone': {
      const tile = { w: 140, h: 76, font: 20 };
      const mk = (set: typeof ODD_EASY[number], at: number, text: string): TapStep => {
        const words = [...set.words[lang]];
        words.splice(at, 0, set.odd[lang]);
        return { kind: 'tap', cols: 2, tile, cells: words.map((label) => ({ label })), targets: [at], text };
      };
      return [mk(ODD_EASY[0], 3, t('tut.oo.1')), mk(ODD_MEDIUM[1], 1, t('tut.oo.2'))];
    }
    case 'sentence': {
      const tile = { w: 100, h: 58, font: 17 };
      const mk = (words: string[], order: number[], text: string): TapStep => ({
        kind: 'tap', cols: order.length > 3 ? 2 : 3, tile: order.length > 3 ? { ...tile, w: 140 } : tile,
        cells: order.map((k) => ({ label: words[k] })), targets: words.map((_, k) => order.indexOf(k)), text,
      });
      const pool = SENTENCES[lang];
      const a = pool.find((x) => x.words.length === 3) ?? pool[0];
      const b = pool.find((x) => x.words.length === 4) ?? pool[1];
      return [mk(a.words, [2, 0, 1], t('tut.sb.1')), mk(b.words, [3, 1, 0, 2], t('tut.sb.2'))];
    }
    default:
      return [];
  }
}

// ---------- Pointer ----------

function Hand({ size = 46 }: { size?: number }) {
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver }),
      Animated.timing(bob, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver }),
    ]));
    a.start();
    return () => a.stop();
  }, [bob]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        transform: [
          { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [6, -4] }) },
          { scale: bob.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
        ],
      }}
    >
      <MaterialCommunityIcons name="hand-pointing-up" size={size} color={P.indigo} style={styles.handShadow} />
    </Animated.View>
  );
}

function useShake() {
  const v = useRef(new Animated.Value(0)).current;
  const run = () => Animated.sequence([8, -8, 5, -5, 0].map((x) => Animated.timing(v, { toValue: x, duration: 50, useNativeDriver: nativeDriver }))).start();
  return [v, run] as const;
}

// ---------- Step views ----------

type StepProps<S> = { step: S; onSolved: () => void; onMiss: () => void; setText: (s: string) => void };

function TapView({ step, onSolved, onMiss, setText }: StepProps<TapStep>) {
  const [phase, setPhase] = useState<'flash' | 'play'>(step.flash ? 'flash' : 'play');
  const [done, setDone] = useState<number[]>([]);
  const [bad, setBad] = useState<number | null>(null);
  const [shake, runShake] = useShake();
  const S = step.cells.length > 4 || (step.flashCells && phase === 'flash') ? 78 : 92;
  const W = step.tile?.w ?? S;
  const H = step.tile?.h ?? S;
  const G = 12;

  useEffect(() => {
    if (phase !== 'flash') return;
    setText(step.flashText ?? step.text);
    const id = setTimeout(() => { setPhase('play'); setText(step.text); }, 2000);
    return () => clearTimeout(id);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const remaining = step.targets.filter((x) => !done.includes(x));
  const next = step.anyOrder ? remaining[0] : step.targets[done.length];

  const tap = (i: number) => {
    if (phase !== 'play' || done.includes(i)) return;
    const ok = step.anyOrder ? remaining.includes(i) : i === next;
    if (!ok) {
      setBad(i);
      runShake();
      buzz.bad();
      onMiss();
      setTimeout(() => setBad(null), 500);
      return;
    }
    buzz.ok();
    const nd = [...done, i];
    setDone(nd);
    if (nd.length === step.targets.length) onSolved();
  };

  const cells = phase === 'flash' && step.flashCells ? step.flashCells : step.cells;
  const cols = phase === 'flash' && step.flashCells ? step.flashCells.length : step.cols;
  const width = cols * W + (cols - 1) * G;

  return (
    <Animated.View style={{ width, transform: [{ translateX: shake }] }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: G }}>
        {cells.map((c, i) => {
          const lit = phase === 'flash' && !step.flashCells && !step.faceDown && step.flash?.includes(i);
          const hidden = step.faceDown && phase === 'play' && !done.includes(i);
          const ok = phase === 'play' && done.includes(i);
          return (
            <Pressable
              key={`${phase}-${i}`}
              onPress={() => tap(i)}
              style={[styles.cell, { width: W, height: H }, lit && styles.cellLit, hidden && styles.cellBack, ok && styles.cellOk, bad === i && styles.cellBad]}
              accessibilityRole="button"
              accessibilityLabel={c.label ?? c.emoji ?? `Tile ${i + 1}`}
            >
              {c.label ? <Text style={[styles.cellText, { fontSize: step.tile?.font ?? S * 0.38 }, ok && { color: '#13A889' }]}>{c.label}</Text> : null}
              {hidden ? <Text style={{ fontSize: S * 0.4, fontWeight: '800', color: '#fff' }}>?</Text> : c.emoji ? <Text style={{ fontSize: S * 0.46 }}>{c.emoji}</Text> : null}
              {ok && <View style={styles.check}><Ionicons name="checkmark" size={11} color="#fff" /></View>}
            </Pressable>
          );
        })}
      </View>
      {phase === 'play' && next !== undefined && (
        <View pointerEvents="none" style={{ position: 'absolute', left: (next % cols) * (W + G) + W * 0.5 - 20, top: Math.floor(next / cols) * (H + G) + H * 0.45 }}>
          <Hand />
        </View>
      )}
    </Animated.View>
  );
}

function ChoiceView({ step, onSolved, onMiss }: StepProps<ChoiceStep>) {
  const [picked, setPicked] = useState<number | null>(null);
  const [bad, setBad] = useState<number | null>(null);
  const [shake, runShake] = useShake();
  const pick = (i: number) => {
    if (picked !== null) return;
    if (i !== step.answer) {
      setBad(i);
      runShake();
      buzz.bad();
      onMiss();
      setTimeout(() => setBad(null), 500);
      return;
    }
    buzz.ok();
    setPicked(i);
    onSolved();
  };
  return (
    <View style={{ alignItems: 'center', alignSelf: 'stretch' }}>
      {step.above && <View style={{ marginBottom: 14 }}>{step.above}</View>}
      <Animated.View style={{ transform: [{ translateX: shake }] }}>{step.card}</Animated.View>
      <View style={styles.options}>
        {step.options.map((o, i) => (
          <View key={o.label} style={{ flex: 1 }}>
            <Pressable
              onPress={() => pick(i)}
              style={({ pressed }) => [styles.option, picked === i && styles.optionOk, bad === i && styles.optionBad, pressed && { transform: [{ scale: 0.96 }] }]}
              accessibilityRole="button"
            >
              {o.dot && <View style={[styles.optDot, { backgroundColor: o.dot }]} />}
              <Text style={[styles.optText, picked === i && { color: '#0E9F63' }]}>{o.label}</Text>
            </Pressable>
            {picked === null && i === step.answer && (
              <View pointerEvents="none" style={styles.optHand}><Hand /></View>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

function DragView({ step, onSolved, onMiss }: StepProps<DragStep>) {
  const [found, setFound] = useState<{ word: string; line: Line }[]>(
    (step.preFound ?? []).map((f, i) => ({ word: f.word, line: { from: f.from, to: f.to, color: FOUND[i % FOUND.length] } })),
  );
  const solved = found.some((f) => f.word === step.target);
  const onSelect = (from: Pos, to: Pos, word: string) => {
    const rev = word.split('').reverse().join('');
    if (word === step.target || rev === step.target) {
      buzz.ok();
      setFound((f) => [...f, { word: step.target, line: { from, to, color: FOUND[f.length % FOUND.length] } }]);
      onSolved();
      return true;
    }
    buzz.bad();
    onMiss();
    return false;
  };
  const cell = 56;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={styles.chips}>
        {step.words.map((w) => {
          const i = found.findIndex((f) => f.word === w);
          return (
            <View key={w} style={[styles.wordChip, i >= 0 && { backgroundColor: found[i].line.color }]}>
              <Text style={[styles.wordChipText, i >= 0 && { textDecorationLine: 'line-through' }]}>{w}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.board}>
        <LetterGrid
          rows={step.rows}
          cell={cell}
          found={found.map((f) => f.line)}
          onSelect={onSelect}
          disabled={solved}
          hint={solved ? null : { from: step.from, to: step.to }}
        />
      </View>
    </View>
  );
}

// ---------- Shell ----------

export default function GameTutorial({ id, onDone, onExit }: { id: TutorialId; onDone: () => void; onExit: () => void }) {
  const { t, lang } = useT();
  const steps = stepsFor(id, t, lang);
  const game = GAMES.find((g) => g.id === id);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<'idle' | 'miss' | 'ok'>('idle');
  const [text, setText] = useState(steps[0]?.kind === 'tap' && (steps[0] as TapStep).flash ? (steps[0] as TapStep).flashText ?? steps[0].text : steps[0]?.text ?? '');
  const finished = index >= steps.length;
  const enter = useRef(new Animated.Value(0)).current;
  const bubble = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  useEffect(() => {
    enter.setValue(0);
    Animated.timing(enter, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
    if (!finished) {
      const s = steps[index];
      setText(s.kind === 'tap' && s.flash ? s.flashText ?? s.text : s.text);
    }
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    bubble.setValue(0);
    Animated.spring(bubble, { toValue: 1, speed: 16, bounciness: 8, useNativeDriver: nativeDriver }).start();
  }, [text, status, bubble]);

  const onMiss = () => {
    setStatus('miss');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus('idle'), 1300);
  };
  const onSolved = () => {
    if (timer.current) clearTimeout(timer.current);
    setStatus('ok');
    timer.current = setTimeout(() => {
      setStatus('idle');
      setIndex((i) => i + 1);
    }, 1000);
  };

  const shown = status === 'miss' ? t('tut.tryAgain') : status === 'ok' ? t('tut.nice') : text;
  const step = steps[index];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG }} edges={['top', 'bottom']}>
      <View style={styles.head}>
        <Pressable onPress={onExit} hitSlop={10} accessibilityLabel="Back" style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={INK} />
        </Pressable>
        <GameIcon id={id} size={58} />
        <View style={{ marginLeft: 14, flex: 1 }}>
          <Text style={styles.cat}>{game ? t(`cat.${game.category}`) : ''}</Text>
          <Text style={styles.gameTitle}>{t(`game.${id}.title`)}</Text>
        </View>
      </View>
      <View style={styles.bar}>
        {!finished ? (
          <Pressable onPress={onDone} style={({ pressed }) => [styles.skip, pressed && { opacity: 0.7 }]} accessibilityRole="button">
            <Text style={styles.skipText}>{t('tut.skip')}</Text>
          </Pressable>
        ) : (
          <Text style={styles.skipText}>{t('tut.howTo')}</Text>
        )}
      </View>

      {!finished && (
        <View style={styles.progress}>
          {steps.map((_, i) => <View key={i} style={[styles.pDot, i <= index && styles.pDotOn, i === index && { width: 22 }]} />)}
          <Text style={styles.pText}>{t('tut.step', { n: index + 1, total: steps.length })}</Text>
        </View>
      )}

      <Animated.View style={[styles.stage, { opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }]}>
        {finished ? (
          <View style={{ alignItems: 'center', paddingHorizontal: 24 }}>
            <BrainBadge size={110} trophy />
            <Text style={styles.readyTitle}>{t('tut.readyTitle')}</Text>
            <Text style={styles.readySub}>{t('tut.readySub')}</Text>
          </View>
        ) : step.kind === 'tap' ? (
          <TapView key={index} step={step} onSolved={onSolved} onMiss={onMiss} setText={setText} />
        ) : step.kind === 'choice' ? (
          <ChoiceView key={index} step={step} onSolved={onSolved} onMiss={onMiss} setText={setText} />
        ) : (
          <DragView key={index} step={step} onSolved={onSolved} onMiss={onMiss} setText={setText} />
        )}
      </Animated.View>

      {finished ? (
        <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
          <Button title={t('tut.start')} variant="purple" arrow onPress={onDone} />
        </View>
      ) : (
        <View style={styles.bubbleRow}>
          <BrainBadge size={46} />
          <Animated.View style={[styles.bubble, { transform: [{ scale: bubble.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}>
            <View style={styles.tail} />
            <Text style={[styles.bubbleText, status === 'miss' && { color: '#E5484D' }, status === 'ok' && { color: '#0E9F63' }]}>{shown}</Text>
          </Animated.View>
        </View>
      )}
    </SafeAreaView>
  );
}

const shadow = { shadowColor: '#3B2E8F', shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 } as const;

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16 },
  back: { marginRight: 8 },
  cat: { fontSize: 14, color: '#667085', fontWeight: '500' },
  gameTitle: { fontSize: 22, fontWeight: '800', color: INK, marginTop: 2 },
  bar: { backgroundColor: P.ink, paddingVertical: 12, alignItems: 'center' },
  skip: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', borderRadius: 999, paddingHorizontal: 44, paddingVertical: 8 },
  skipText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  progress: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 },
  pDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D0D5E2' },
  pDotOn: { backgroundColor: P.indigo },
  pText: { marginLeft: 8, fontSize: 12, color: '#667085', fontWeight: '600' },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  cell: { ...shadow, backgroundColor: '#fff', borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#ECEEF5' },
  cellLit: { backgroundColor: P.indigo, borderColor: P.indigo },
  cellBack: { backgroundColor: '#0EA5E9', borderColor: '#38BDF8' },
  cellOk: { backgroundColor: '#E6F8F2', borderColor: '#A6E6D2' },
  cellBad: { backgroundColor: '#FFF1F1', borderColor: '#F97066', borderWidth: 2 },
  cellText: { fontWeight: '800', color: INK },
  check: { position: 'absolute', top: -5, right: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: '#13A889', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  bigCard: { ...shadow, width: 230, height: 140, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  now: { fontSize: 11, color: '#667085', fontWeight: '700', letterSpacing: 1, marginTop: 10 },
  slot: { width: 64, height: 72, borderRadius: 14, backgroundColor: '#F1FBF8', borderWidth: 1.5, borderColor: '#14B39A', alignItems: 'center', justifyContent: 'center' },
  ago: { fontSize: 10, color: '#667085', marginTop: 4 },
  options: { flexDirection: 'row', gap: 12, marginTop: 26, alignSelf: 'stretch' },
  option: { ...shadow, height: 56, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#E4E7F0', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  optionOk: { borderColor: '#22C55E', backgroundColor: '#EFFBF3' },
  optionBad: { borderColor: '#F97066', backgroundColor: '#FFF1F1' },
  optDot: { width: 14, height: 14, borderRadius: 7, marginRight: 8 },
  optText: { fontSize: 16, fontWeight: '700', color: INK },
  optHand: { position: 'absolute', bottom: -40, alignSelf: 'center' },
  chips: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  wordChip: { backgroundColor: '#C9D3E3', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 8, minWidth: 82, alignItems: 'center' },
  wordChipText: { fontSize: 16, fontWeight: '700', color: INK, letterSpacing: 1 },
  board: { ...shadow, backgroundColor: '#fff', borderRadius: 20, padding: 10 },
  bubbleRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 16, paddingBottom: 14 },
  bubble: { ...shadow, flex: 1, marginLeft: 14, backgroundColor: '#fff', borderRadius: 22, paddingVertical: 22, paddingHorizontal: 20, minHeight: 92, justifyContent: 'center' },
  tail: { position: 'absolute', left: -9, bottom: 18, width: 20, height: 20, backgroundColor: '#fff', transform: [{ rotate: '45deg' }], borderRadius: 3 },
  bubbleText: { fontSize: 18, fontWeight: '600', color: INK, textAlign: 'center', lineHeight: 25 },
  readyTitle: { fontSize: 26, fontWeight: '800', color: INK, marginTop: 20 },
  readySub: { fontSize: 15, color: '#667085', textAlign: 'center', marginTop: 8, lineHeight: 22 },
  handShadow: { textShadowColor: 'rgba(255,255,255,0.95)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 0 } },
});
