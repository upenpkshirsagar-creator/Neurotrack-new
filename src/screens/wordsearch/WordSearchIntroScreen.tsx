import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import GameIntro from '../../components/GameIntro';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

const HERO = ['TRAIN', 'OBKEL', 'MIRDS', 'ANPYU'];

export default function WordSearchIntroScreen({ navigation }: RootProps<'WordSearchIntro'>) {
  const { t } = useT();
  return (
    <GameIntro
      gameId="wordsearch"
      heroColor="#1D6FF2"
      hero={(
        <View style={styles.board}>
          <View style={styles.capsule} />
          {HERO.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {row.split('').map((ch, c) => (
                <View key={c} style={styles.cell}><Text style={[styles.ch, r === 0 && { color: '#fff' }]}>{ch}</Text></View>
              ))}
            </View>
          ))}
        </View>
      )}
      pill={t('ws.pill')}
      pillBg="#E6EEFF"
      pillFg="#1D6FF2"
      title={t('game.wordsearch.title')}
      desc={t('ws.desc')}
      steps={[
        { title: t('c.watch'), sub: t('ws.s1') },
        { title: t('ws.swipe'), sub: t('ws.s2') },
        { title: t('c.levelUp'), sub: t('ws.s3') },
      ]}
      meta={t('ws.meta')}
      onBack={() => navigation.goBack()}
      onStart={() => navigation.replace('WordSearchGame')}
      onHowTo={() => navigation.replace('WordSearchGame', { tutorial: true })}
    />
  );
}

const C = 34;
const styles = StyleSheet.create({
  board: { backgroundColor: '#fff', borderRadius: 18, padding: 8 },
  capsule: { position: 'absolute', left: 8, top: 8 + C * 0.1, width: C * 5, height: C * 0.8, borderRadius: C * 0.4, backgroundColor: '#5B4CFF' },
  cell: { width: C, height: C, alignItems: 'center', justifyContent: 'center' },
  ch: { fontSize: 17, fontWeight: '800', color: '#141A3A' },
});
