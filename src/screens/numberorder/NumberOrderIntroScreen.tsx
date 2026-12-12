import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import GameIntro from '../../components/GameIntro';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

const NUMS = [12, 3, 27, 8];

export default function NumberOrderIntroScreen({ navigation }: RootProps<'NumberOrderIntro'>) {
  const { t } = useT();
  return (
    <GameIntro
      gameId="numberorder"
      heroColor="#3D7BFF"
      hero={(
        <View style={styles.grid}>
          {NUMS.map((n, i) => (
            <View key={n} style={[styles.tile, i === 1 && styles.tileOn]}>
              <Text style={[styles.num, i === 1 && { color: '#fff' }]}>{n}</Text>
            </View>
          ))}
        </View>
      )}
      pill={t('no.pill')}
      pillBg="#E6EEFF"
      pillFg="#2F6BFF"
      title={t('game.numberorder.title')}
      desc={t('no.desc')}
      steps={[
        { title: t('c.watch'), sub: t('no.s1') },
        { title: t('c.recall'), sub: t('no.s2') },
        { title: t('c.levelUp'), sub: t('no.s3') },
      ]}
      meta={t('no.meta')}
      onBack={() => navigation.goBack()}
      onStart={() => navigation.replace('NumberOrderGame')}
      onHowTo={() => navigation.replace('NumberOrderGame', { tutorial: true })}
    />
  );
}

const styles = StyleSheet.create({
  grid: { width: 186, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: 88, height: 60, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  tileOn: { backgroundColor: '#1B3FBF', borderWidth: 2, borderColor: '#6E95FF' },
  num: { fontSize: 28, fontWeight: '800', color: '#141A3A' },
});
