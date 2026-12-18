import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Header, ProgressBar, Screen, fmtTime, useCountdown } from '../../components/ui';
import { img } from '../../components/illustrations';
import { useConfirm } from '../../components/confirm';
import { colors, radius, type } from '../../theme';
import { createMemorySession, MemoryResult, submitMemoryAnswers } from '../../data/api';
import { MEMORY_CONFIG, MemoryItem } from '../../data/mockData';
import { useApp } from '../../state/AppContext';
import type { RootProps } from '../../navigation/types';
import { timeScale } from '../../data/settings';

type Phase = 'memorize' | 'recall' | 'results';
type TileState = 'correct' | 'incorrect' | 'selected' | undefined;

const STEP: Record<Phase, string> = { memorize: '1 Memorize', recall: '2 Recall', results: '3 Results' };
const PROGRESS: Record<Phase, number> = { memorize: 0.33, recall: 0.66, results: 1 };

function Tile({ item, cols, state, onPress }: { item: MemoryItem; cols: number; state?: TileState; onPress?: () => void }) {
  const border = state === 'correct' ? colors.success : state === 'incorrect' ? colors.danger : state === 'selected' ? colors.primary : 'transparent';
  const bg = state === 'correct' ? '#F0FBF6' : state === 'incorrect' ? colors.dangerSoft : state === 'selected' ? colors.primarySoft : '#F5F7FB';
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={item.label}
      accessibilityState={{ selected: state === 'selected' }}
      style={[styles.tile, { width: `${(100 - (cols - 1) * 3) / cols}%`, borderColor: border, backgroundColor: bg }]}
    >
      <Text style={{ fontSize: cols === 4 ? 28 : 34 }}>{item.emoji}</Text>
    </Pressable>
  );
}

function MetaRow({ count }: { count: number }) {
  return (
    <View style={styles.meta}>
      <View style={styles.metaItem}><Ionicons name="time-outline" size={14} color={colors.muted} /><Text style={styles.metaText}>2 mins</Text></View>
      <View style={styles.metaItem}><Ionicons name="eye-outline" size={14} color={colors.muted} /><Text style={styles.metaText}>{count} items</Text></View>
      <View style={styles.metaItem}><Ionicons name="refresh-outline" size={14} color={colors.muted} /><Text style={styles.metaText}>Remember & recall</Text></View>
    </View>
  );
}

export default function MemoryTestScreen({ navigation }: RootProps<'MemoryTest'>) {
  const [scale] = useState(timeScale);
  const { addMemoryResult } = useApp();
  const ask = useConfirm();
  const [phase, setPhase] = useState<Phase>('memorize');
  const [session, setSession] = useState<{ shown: MemoryItem[]; options: MemoryItem[] } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<MemoryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [round, setRound] = useState(0);
  const recallStart = useRef(Date.now());

  useEffect(() => {
    createMemorySession().then(setSession);
  }, [round]);

  const submit = async () => {
    if (!session || loading) return;
    setLoading(true);
    const secs = Math.round((Date.now() - recallStart.current) / 1000);
    const r = await submitMemoryAnswers(session.shown, session.options, selected, secs);
    addMemoryResult(r);
    setResult(r);
    setLoading(false);
    setPhase('results');
  };

  const startRecall = () => {
    recallStart.current = Date.now();
    setPhase('recall');
  };

  const memLeft = useCountdown(MEMORY_CONFIG.memorizeSeconds * scale, phase === 'memorize' && !!session, startRecall, round);
  const recLeft = useCountdown(MEMORY_CONFIG.recallSeconds * scale, phase === 'recall', submit, round);

  const quit = () => {
    if (phase === 'results') return navigation.goBack();
    ask({ title: 'Quit test?', message: 'Your progress in this test will be lost.', confirmText: 'Quit', cancelText: 'Continue test', destructive: true }, () => navigation.goBack());
  };

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const retry = () => {
    setSelected([]);
    setResult(null);
    setSession(null);
    setPhase('memorize');
    setRound((r) => r + 1);
  };

  const top = (
    <>
      <Header
        title="Memory Test"
        onBack={quit}
        right={(
          <Pressable onPress={quit} hitSlop={10}>
            <Text style={{ color: colors.danger, fontSize: 13 }}>Quit</Text>
          </Pressable>
        )}
      />
      <Text style={{ fontSize: 12, color: colors.muted }}>Step: <Text style={{ color: colors.text }}>{STEP[phase]}</Text></Text>
      <View style={{ marginTop: 8 }}><ProgressBar value={PROGRESS[phase]} /></View>
    </>
  );

  if (!session) {
    return (
      <Screen>
        {top}
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.muted }}>Loading…</Text>
        </View>
      </Screen>
    );
  }

  if (phase === 'results' && result) {
    const shownIds = result.shown.map((s) => s.id);
    return (
      <Screen scroll>
        {top}
        <View style={[styles.titleRow, { marginTop: 16 }]}>
          <View style={{ flex: 1 }}>
            <Text style={type.h1}>{result.score >= 65 ? 'Great Job!' : 'Nice effort!'}</Text>
            <Text style={[type.body, { marginTop: 4 }]}>You&apos;ve completed the memory test</Text>
          </View>
          <Image source={img.brainCheer} style={{ width: 110, height: 72 }} resizeMode="contain" />
        </View>
        <Card style={{ marginTop: 12 }}>
          <Text style={{ fontSize: 13, color: colors.muted }}>Your Score</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <Text>
              <Text style={{ fontSize: 36, fontWeight: '700', color: colors.text }}>{result.correct}</Text>
              <Text style={{ fontSize: 22, fontWeight: '600', color: colors.muted }}> / {result.total}</Text>
            </Text>
            <Text style={{ color: result.score >= 85 ? colors.success : result.score >= 65 ? colors.primary : colors.warning, fontWeight: '600', marginBottom: 8 }}>
              {result.score >= 85 ? 'Excellent' : result.score >= 65 ? 'Good' : result.score >= 45 ? 'Average' : 'Needs work'}
            </Text>
          </View>
          <Text style={type.small}>You remembered {result.correct} out of {result.total} items correctly.</Text>
          <View style={styles.stats}>
            <View style={styles.stat}><Text style={[styles.statNum, { color: colors.success }]}>{result.correct}</Text><Text style={styles.statLbl}>Correct</Text></View>
            <View style={[styles.stat, styles.statMid]}><Text style={[styles.statNum, { color: colors.danger }]}>{result.incorrect}</Text><Text style={styles.statLbl}>Incorrect</Text></View>
            <View style={styles.stat}><Text style={styles.statNum}>{fmtTime(result.seconds)}</Text><Text style={styles.statLbl}>Time Taken</Text></View>
          </View>
        </Card>
        <Card style={{ marginTop: 12 }}>
          <Text style={[type.h3, { textAlign: 'center', fontSize: 15 }]}>Your answers</Text>
          <View style={styles.grid}>
            {result.options.map((it) => {
              const picked = result.selected.includes(it.id);
              const state: TileState = picked ? (shownIds.includes(it.id) ? 'correct' : 'incorrect') : undefined;
              return <Tile key={it.id} item={it} cols={4} state={state} />;
            })}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 12 }}>
            <View style={styles.legend}><View style={[styles.legendDot, { backgroundColor: colors.success }]} /><Text style={type.small}>Correct</Text></View>
            <View style={styles.legend}><View style={[styles.legendDot, { backgroundColor: colors.danger }]} /><Text style={type.small}>Incorrect</Text></View>
          </View>
        </Card>
        <Button title="View Insights" arrow style={{ marginTop: 16 }} onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Main', params: { screen: 'Insights' } }] })} />
        <Button title="Try Again" variant="outline" onPress={retry} style={{ marginTop: 10 }} />
      </Screen>
    );
  }

  if (phase === 'recall') {
    return (
      <Screen scroll>
        {top}
        <View style={styles.timerRow}>
          <Ionicons name="timer-outline" size={14} color={recLeft <= 10 ? colors.danger : colors.muted} />
          <Text style={[styles.timerText, recLeft <= 10 && { color: colors.danger }]}>{fmtTime(recLeft)} Remaining</Text>
        </View>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={type.h1}>Choose the{'\n'}correct answers</Text>
            <Text style={[type.body, { marginTop: 6 }]}>Select all that you remember</Text>
          </View>
          <Image source={img.brainReading} style={{ width: 110, height: 100 }} resizeMode="contain" />
        </View>
        <View style={[styles.meta, { justifyContent: 'space-between' }]}>
          <Text style={{ fontSize: 13, color: colors.muted }}>
            Selected: <Text style={{ color: colors.text, fontWeight: '600' }}>{selected.length} of {session.shown.length}</Text>
          </Text>
          <Text style={{ fontSize: 13, color: colors.muted }}>Choose all that apply</Text>
        </View>
        <Card style={{ marginTop: 12 }}>
          <Text style={[type.h3, { textAlign: 'center', fontSize: 15 }]}>Select the items you remember</Text>
          <View style={styles.grid}>
            {session.options.map((it) => (
              <Tile key={it.id} item={it} cols={4} state={selected.includes(it.id) ? 'selected' : undefined} onPress={() => toggle(it.id)} />
            ))}
          </View>
        </Card>
        <Text style={[type.small, { textAlign: 'center', marginTop: 12 }]}>Select only the items you remember</Text>
        <Button title="Submit Answers" arrow onPress={submit} loading={loading} disabled={selected.length === 0} style={{ marginTop: 16 }} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      {top}
      <View style={styles.timerRow}>
        <Ionicons name="timer-outline" size={14} color={colors.muted} />
        <Text style={styles.timerText}>{fmtTime(memLeft)} Remaining</Text>
      </View>
      <View style={styles.titleRow}>
        <View style={{ flex: 1 }}>
          <Text style={type.h1}>Memory Test</Text>
          <Text style={[type.body, { marginTop: 6 }]}>Look at each object carefully and try to remember them.</Text>
          <MetaRow count={session.shown.length} />
        </View>
        <Image source={img.brainReading} style={{ width: 110, height: 100 }} resizeMode="contain" />
      </View>
      <Card style={{ marginTop: 12 }}>
        <Text style={[type.h3, { textAlign: 'center', fontSize: 15 }]}>Memorize the following objects</Text>
        <View style={styles.grid}>
          {session.shown.map((it) => <Tile key={it.id} item={it} cols={3} />)}
        </View>
      </Card>
      <Text style={[type.small, { textAlign: 'center', marginTop: 12 }]}>Remember these items — we&apos;ll ask you next</Text>
      <Button title="Begin Test" arrow onPress={startRecall} style={{ marginTop: 16 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  timerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 12 },
  timerText: { fontSize: 12, color: colors.muted, marginLeft: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingVertical: 12, marginTop: 8, gap: 10, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
  metaText: { fontSize: 12, color: colors.muted, marginLeft: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 14 },
  tile: { aspectRatio: 1, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  stats: { flexDirection: 'row', marginTop: 12, paddingVertical: 12 },
  stat: { flex: 1, alignItems: 'center' },
  statMid: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border },
  statNum: { fontSize: 18, fontWeight: '600', color: colors.text },
  statLbl: { fontSize: 11, color: colors.muted, marginTop: 2 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
});
