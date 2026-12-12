import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, FadeIn, Header, Screen, nativeDriver } from './ui';
import ScoreTrend from './ScoreTrend';
import { P } from '../screens/pattern/palette';
import { useT } from '../i18n';

function Star({ on, big, delay }: { on: boolean; big?: boolean; delay: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, delay, useNativeDriver: nativeDriver, speed: 10, bounciness: 12 }).start();
  }, [v, delay]);
  return (
    <Animated.View style={{ transform: [{ scale: v }], marginHorizontal: 4, marginTop: big ? 0 : 8 }}>
      <Ionicons name="star" size={big ? 58 : 46} color={on ? P.gold : '#E4E1FA'} />
    </Animated.View>
  );
}

export type ResultStat = { v: string; l: string };

/** Shared results screen: stars, animated score, stats, insight, trend and next actions. */
export default function GameResults({
  stars, title, sub, score, delta, stats, insight, trend, onAgain, onBack, onInsights,
}: {
  stars: number; title: string; sub: string; score: number; delta: number | null; stats: ResultStat[];
  insight: string; trend: number[]; onAgain: () => void; onBack: () => void; onInsights: () => void;
}) {
  const { t } = useT();
  const [shown, setShown] = useState(0);
  const count = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const id = count.addListener(({ value }) => setShown(Math.round(value)));
    Animated.timing(count, { toValue: score, duration: 900, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => count.removeListener(id);
  }, [count, score]);

  return (
    <Screen scroll edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header title={t('c.sessionCompleted')} onBack={onBack} />
      <View style={styles.stars}>
        {[0, 1, 2].map((i) => <Star key={i} on={i < stars} big={i === 1} delay={140 + i * 150} />)}
      </View>
      <FadeIn delay={100}>
        <Text style={styles.rTitle}>{title}</Text>
        <Text style={styles.rSub}>{sub}</Text>
        <View style={[styles.scoreCard, { backgroundColor: P.indigo }]}>
          <Text style={styles.scoreLabel}>{t('c.score')}</Text>
          <Text style={styles.scoreNum}>{shown.toLocaleString('en-IN')}</Text>
          {delta !== null && (
            <View style={styles.deltaPill}>
              <Text style={styles.deltaText}>{t('c.vsLast', { sign: delta > 0 ? '+' : '', n: delta })}</Text>
            </View>
          )}
        </View>
      </FadeIn>
      <FadeIn delay={200}>
        <View style={styles.statsRow}>
          {stats.map((s) => (
            <View key={s.l} style={styles.stat}>
              <Text style={[styles.statV, { color: P.ink }]}>{s.v}</Text>
              <Text style={[styles.statL, { color: P.sub }]}>{s.l}</Text>
            </View>
          ))}
        </View>
      </FadeIn>
      <FadeIn delay={300}>
        <View style={styles.insight}>
          <View style={[styles.insightIcon, { backgroundColor: P.indigo }]}>
            <Ionicons name="checkmark" size={16} color="#fff" />
          </View>
          <Text style={styles.insightText}>{insight}</Text>
        </View>
        <ScoreTrend scores={trend} title={t('c.yourProgress')} />
      </FadeIn>
      <FadeIn delay={400}>
        <Button title={t('c.playAgain')} variant="purple" onPress={onAgain} style={{ backgroundColor: P.indigo, marginTop: 16, height: 56, borderRadius: 16 }} />
        <Pressable onPress={onBack} style={({ pressed }) => [styles.ghost, pressed && { opacity: 0.8 }]}>
          <Text style={[styles.ghostText, { color: P.indigo }]}>{t('c.backToGames')}</Text>
        </Pressable>
        <Pressable onPress={onInsights} style={styles.link} hitSlop={8}>
          <Ionicons name="stats-chart" size={15} color="#1F6BFF" />
          <Text style={styles.linkText}>{t('c.viewInsights')}</Text>
        </Pressable>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', marginTop: 8 },
  rTitle: { fontSize: 30, fontWeight: '800', color: '#1B1A4A', textAlign: 'center', marginTop: 14 },
  rSub: { fontSize: 14, color: '#7A7F99', textAlign: 'center', marginTop: 12 },
  scoreCard: { borderRadius: 26, paddingVertical: 26, alignItems: 'center', marginTop: 22 },
  scoreLabel: { color: '#E1DEFF', fontSize: 13, fontWeight: '600', letterSpacing: 0.5 },
  scoreNum: { color: '#fff', fontSize: 60, fontWeight: '800', marginTop: 4, lineHeight: 68 },
  deltaPill: { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 5, marginTop: 8 },
  deltaText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  stat: { flex: 1, backgroundColor: '#fff', borderRadius: 18, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: '#E9ECF5' },
  statV: { fontSize: 20, fontWeight: '800' },
  statL: { fontSize: 12, marginTop: 4, textAlign: 'center' },
  insight: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8E6FD', borderRadius: 18, padding: 16, marginTop: 14 },
  insightIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  insightText: { flex: 1, marginLeft: 14, fontSize: 14, lineHeight: 21, color: '#2A2A55' },
  ghost: { height: 56, borderRadius: 16, borderWidth: 1.5, borderColor: '#DCD8FF', backgroundColor: '#F6F5FF', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  ghostText: { fontSize: 17, fontWeight: '700' },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16, marginBottom: 4 },
  linkText: { color: '#1F6BFF', fontSize: 15, fontWeight: '600' },
});
