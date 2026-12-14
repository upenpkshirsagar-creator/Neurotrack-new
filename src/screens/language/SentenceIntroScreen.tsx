import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import GameIntro from '../../components/GameIntro';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';
import { SENTENCES } from './content';
import { SENTENCE_COLOR } from './SentenceGameScreen';

export default function SentenceIntroScreen({ navigation }: RootProps<'SentenceIntro'>) {
  const { t, lang } = useT();
  const words = SENTENCES[lang][0].words;
  const jumbled = [...words].reverse();
  return (
    <GameIntro
      gameId="sentence"
      heroColor={SENTENCE_COLOR}
      hero={(
        <View style={{ alignItems: 'center', gap: 12 }}>
          <View style={styles.row}>
            {jumbled.map((w, i) => (
              <View key={w} style={[styles.chip, { transform: [{ rotate: `${(i - 1) * 5}deg` }] }]}><Text style={styles.word}>{w}</Text></View>
            ))}
          </View>
          <View style={styles.line}>
            {words.map((w) => <View key={w} style={styles.placed}><Text style={styles.word}>{w}</Text></View>)}
          </View>
        </View>
      )}
      pill={t('sb.pill')}
      pillBg="#E3F5EA"
      pillFg={SENTENCE_COLOR}
      title={t('game.sentence.title')}
      desc={t('sb.desc')}
      steps={[
        { title: t('oo.t1'), sub: t('sb.s1') },
        { title: t('oo.t2'), sub: t('sb.s2') },
        { title: t('c.levelUp'), sub: t('sb.s3') },
      ]}
      meta={t('sb.meta')}
      onBack={() => navigation.goBack()}
      onStart={() => navigation.replace('SentenceGame')}
      onHowTo={() => navigation.replace('SentenceGame', { tutorial: true })}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chip: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
  line: { flexDirection: 'row', gap: 6, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 14, padding: 8 },
  placed: { backgroundColor: '#E3F5EA', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  word: { fontSize: 15, fontWeight: '800', color: '#141A3A' },
});
