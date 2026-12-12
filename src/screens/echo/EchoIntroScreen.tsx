import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GameIntro from '../../components/GameIntro';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

export default function EchoIntroScreen({ navigation }: RootProps<'EchoIntro'>) {
  const { t } = useT();
  return (
    <GameIntro
      gameId="echo"
      heroColor="#14B39A"
      hero={(
        <View style={{ width: 150, height: 120 }}>
          <View style={[styles.card, { left: 0, top: 18, opacity: 0.35 }]} />
          <View style={[styles.card, { left: 24, top: 9, opacity: 0.6 }]} />
          <View style={[styles.card, { left: 48, top: 0 }]}>
            <Ionicons name="star" size={40} color="#F5B400" />
          </View>
        </View>
      )}
      pill={t('ec.pill')}
      pillBg="#DDF6F0"
      pillFg="#0E9C84"
      title={t('game.echo.title')}
      desc={t('ec.desc')}
      steps={[
        { title: t('c.watch'), sub: t('ec.s1') },
        { title: t('c.remember'), sub: t('ec.s2') },
        { title: t('c.levelUp'), sub: t('ec.s3') },
      ]}
      meta={t('ec.meta')}
      onBack={() => navigation.goBack()}
      onStart={() => navigation.replace('EchoGame')}
      onHowTo={() => navigation.replace('EchoGame', { tutorial: true })}
    />
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', width: 92, height: 112, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
