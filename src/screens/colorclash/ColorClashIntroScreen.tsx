import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import GameIntro from '../../components/GameIntro';
import { INK, INK_KEYS, ROUND_SECS } from './colors';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

export default function ColorClashIntroScreen({ navigation }: RootProps<'ColorClashIntro'>) {
  const { t } = useT();
  return (
    <GameIntro
      gameId="colorclash"
      heroColor="#FF6A4D"
      hero={(
        <View style={styles.card}>
          <Text style={styles.cardHint}>{t('cc.hint')}</Text>
          <Text style={[styles.cardWord, { color: INK.red }]} adjustsFontSizeToFit numberOfLines={1}>{t('cc.blue').toUpperCase()}</Text>
          <View style={styles.dots}>
            {INK_KEYS.map((k) => <View key={k} style={[styles.dot, { backgroundColor: INK[k] }]} />)}
          </View>
        </View>
      )}
      pill={t('cc.pill')}
      pillBg="#FFE9E4"
      pillFg="#F0604D"
      title={t('game.colorclash.title')}
      desc={t('cc.desc')}
      steps={[
        { title: t('c.watch'), sub: t('cc.s1') },
        { title: t('c.recall'), sub: t('cc.s2') },
        { title: t('c.levelUp'), sub: t('cc.s3') },
      ]}
      meta={t('cc.meta', { n: ROUND_SECS })}
      onBack={() => navigation.goBack()}
      onStart={() => navigation.replace('ColorClashGame')}
      onHowTo={() => navigation.replace('ColorClashGame', { tutorial: true })}
    />
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 18, paddingHorizontal: 24, paddingVertical: 18, alignItems: 'center', width: 210 },
  cardHint: { fontSize: 12, color: '#475467' },
  cardWord: { fontSize: 50, fontWeight: '900', letterSpacing: -1, marginTop: 2 },
  dots: { flexDirection: 'row', gap: 8, marginTop: 6 },
  dot: { width: 20, height: 20, borderRadius: 10 },
});
