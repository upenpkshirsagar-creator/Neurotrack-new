import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import GameIntro from '../../components/GameIntro';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';
import { ODD_EASY } from './content';
import { ODD_COLOR } from './OddOneOutGameScreen';

export default function OddOneOutIntroScreen({ navigation }: RootProps<'OddOneOutIntro'>) {
  const { t, lang } = useT();
  const set = ODD_EASY[0];
  const words = [set.words[lang][0], set.words[lang][1], set.odd[lang], set.words[lang][2]];
  return (
    <GameIntro
      gameId="oddone"
      heroColor={ODD_COLOR}
      hero={(
        <View style={styles.grid}>
          {words.map((w, i) => (
            <View key={w} style={[styles.card, i === 2 && styles.odd]}>
              <Text style={[styles.word, i === 2 && { color: '#fff' }]} numberOfLines={1}>{w}</Text>
            </View>
          ))}
        </View>
      )}
      pill={t('oo.pill')}
      pillBg="#FDE7F0"
      pillFg={ODD_COLOR}
      title={t('game.oddone.title')}
      desc={t('oo.desc')}
      steps={[
        { title: t('oo.t1'), sub: t('oo.s1') },
        { title: t('oo.t2'), sub: t('oo.s2') },
        { title: t('c.levelUp'), sub: t('oo.s3') },
      ]}
      meta={t('oo.meta')}
      onBack={() => navigation.goBack()}
      onStart={() => navigation.replace('OddOneOutGame')}
      onHowTo={() => navigation.replace('OddOneOutGame', { tutorial: true })}
    />
  );
}

const styles = StyleSheet.create({
  grid: { width: 236, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: 113, height: 52, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  odd: { backgroundColor: '#141A3A', transform: [{ rotate: '-4deg' }] },
  word: { fontSize: 16, fontWeight: '800', color: '#141A3A' },
});
