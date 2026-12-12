import React from 'react';
import { StyleSheet, View } from 'react-native';
import GameIntro from '../../components/GameIntro';
import { P } from './palette';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

const LIT = [1, 3, 5, 7];

export default function PatternIntroScreen({ navigation }: RootProps<'PatternIntro'>) {
  const { t } = useT();
  return (
    <GameIntro
      gameId="pattern"
      heroColor={P.indigo}
      hero={(
        <View style={styles.grid}>
          {Array.from({ length: 9 }).map((_, i) => (
            <View key={i} style={[styles.tile, { backgroundColor: LIT.includes(i) ? '#fff' : 'rgba(255,255,255,0.22)' }]} />
          ))}
        </View>
      )}
      pill={t('pr.pill')}
      pillBg="#E8E5FF"
      pillFg={P.indigo}
      title={t('game.pattern.title')}
      desc={t('pr.desc')}
      steps={[
        { title: t('c.watch'), sub: t('pr.s1') },
        { title: t('c.recall'), sub: t('pr.s2') },
        { title: t('c.levelUp'), sub: t('pr.s3') },
      ]}
      meta={t('pr.meta')}
      onBack={() => navigation.goBack()}
      onStart={() => navigation.replace('PatternGame')}
      onHowTo={() => navigation.replace('PatternGame', { tutorial: true })}
    />
  );
}

const styles = StyleSheet.create({
  grid: { width: 168, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: 50, height: 50, borderRadius: 12 },
});
