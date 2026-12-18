import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import GameIntro from '../../components/GameIntro';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';
import { PAIRS_COLOR } from './PairsGameScreen';

export default function PairsIntroScreen({ navigation }: RootProps<'PairsIntro'>) {
  const { t } = useT();
  return (
    <GameIntro
      gameId="pairs"
      heroColor={PAIRS_COLOR}
      hero={(
        <View style={styles.grid}>
          {['🎸', null, null, '🎸'].map((p, i) => (
            <View key={i} style={[styles.card, !p && styles.back]}>
              <Text style={{ fontSize: p ? 30 : 26, fontWeight: '800', color: '#fff' }}>{p ?? '?'}</Text>
            </View>
          ))}
        </View>
      )}
      pill={t('pc.pill')}
      pillBg="#E0F4FD"
      pillFg="#0377A8"
      title={t('game.pairs.title')}
      desc={t('pc.desc')}
      steps={[
        { title: t('c.watch'), sub: t('pc.s1') },
        { title: t('c.remember'), sub: t('pc.s2') },
        { title: t('c.levelUp'), sub: t('pc.s3') },
      ]}
      meta={t('pc.meta')}
      onBack={() => navigation.goBack()}
      onStart={() => navigation.replace('PairsGame')}
      onHowTo={() => navigation.replace('PairsGame', { tutorial: true })}
    />
  );
}

const styles = StyleSheet.create({
  grid: { width: 130, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: 60, height: 60, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  back: { backgroundColor: 'rgba(255,255,255,0.28)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
});
