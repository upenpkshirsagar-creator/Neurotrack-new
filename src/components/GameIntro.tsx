import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Button, FadeIn, Header, Screen } from './ui';
import { GameStat, loadGameStats } from '../data/gameStats';
import { P } from '../screens/pattern/palette';
import { useT } from '../i18n';

export type IntroStep = { title: string; sub: string };

/** Shared intro layout for every brain game: hero, steps, personal stats and the CTA. */
export default function GameIntro({
  gameId, heroColor, hero, pill, pillBg, pillFg, title, desc, steps, meta, onBack, onStart, onHowTo,
}: {
  gameId: string; heroColor: string; hero: React.ReactNode; pill: string; pillBg: string; pillFg: string;
  title: string; desc: string; steps: IntroStep[]; meta: string; onBack: () => void; onStart: () => void; onHowTo?: () => void;
}) {
  const { t } = useT();
  const [stat, setStat] = useState<GameStat | null>(null);
  useFocusEffect(useCallback(() => {
    loadGameStats().then((s) => setStat(s[gameId] ?? null));
  }, [gameId]));

  return (
    <Screen edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header
        title={t('c.brainGame')}
        onBack={onBack}
        right={onHowTo ? (
          <Pressable onPress={onHowTo} hitSlop={10} style={styles.howTo} accessibilityRole="button">
            <Ionicons name="help-circle-outline" size={17} color={P.indigo} />
            <Text style={styles.howToText}>{t('tut.howTo')}</Text>
          </Pressable>
        ) : undefined}
      />
      <FadeIn from={10}>
        <View style={[styles.hero, { backgroundColor: heroColor }]}>
          <View style={styles.blobA} />
          <View style={styles.blobB} />
          {hero}
        </View>
      </FadeIn>
      <FadeIn delay={80}>
        <View style={[styles.pill, { backgroundColor: pillBg }]}>
          <Text style={[styles.pillText, { color: pillFg }]}>{pill}</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.desc}>{desc}</Text>
        <View style={styles.steps}>
          {steps.map((s, i) => (
            <View key={i} style={styles.step}>
              <View style={styles.num}><Text style={styles.numText}>{i + 1}</Text></View>
              <Text style={styles.stepTitle}>{s.title}</Text>
              <Text style={styles.stepSub}>{s.sub}</Text>
            </View>
          ))}
        </View>
        {stat ? (
          <View style={styles.prog}>
            {[
              { l: t('c.yourBest'), v: stat.best.toLocaleString('en-IN') },
              { l: t('c.lastGame'), v: stat.last.toLocaleString('en-IN') },
              { l: t('c.played'), v: `${stat.plays}×` },
            ].map((x, i) => (
              <React.Fragment key={x.l}>
                {i > 0 && <View style={styles.sep} />}
                <View style={{ flex: 1 }}>
                  <Text style={styles.progL}>{x.l}</Text>
                  <Text style={styles.progV}>{x.v}</Text>
                </View>
              </React.Fragment>
            ))}
          </View>
        ) : (
          <Text style={styles.meta}>{meta}</Text>
        )}
      </FadeIn>
      <View style={{ flex: 1 }} />
      <FadeIn delay={160}>
        <Button
          title={stat ? t('c.beatBest') : t('c.startGame')}
          variant="purple"
          onPress={onStart}
          style={{ backgroundColor: P.indigo, marginBottom: 12 }}
        />
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  howTo: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFEDFF', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  howToText: { color: P.indigo, fontSize: 13, fontWeight: '700', marginLeft: 4 },
  hero: { height: 200, borderRadius: 24, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginTop: 4 },
  blobA: { position: 'absolute', left: -40, top: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(255,255,255,0.09)' },
  blobB: { position: 'absolute', right: -50, bottom: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.09)' },
  pill: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, marginTop: 14 },
  pillText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '700', color: P.ink, marginTop: 8 },
  desc: { fontSize: 14, lineHeight: 21, color: '#475467', marginTop: 6 },
  steps: { flexDirection: 'row', gap: 10, marginTop: 16 },
  step: { flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#EEF0F6' },
  num: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#1F6BFF', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  numText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  stepTitle: { fontSize: 14, fontWeight: '600', color: P.ink },
  stepSub: { fontSize: 11, lineHeight: 15, color: P.sub, marginTop: 4 },
  meta: { textAlign: 'center', fontSize: 13, color: '#475467', marginTop: 16 },
  prog: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, marginTop: 14, borderWidth: 1, borderColor: '#EEF0F6' },
  progL: { fontSize: 11, color: P.sub, textAlign: 'center' },
  progV: { fontSize: 17, fontWeight: '700', color: P.ink, textAlign: 'center', marginTop: 2 },
  sep: { width: 1, height: 28, backgroundColor: '#EEF0F6' },
});
