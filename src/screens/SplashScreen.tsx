import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ExpoSplash from 'expo-splash-screen';
import { img } from '../components/illustrations';
import { nativeDriver } from '../components/ui';
import { useApp } from '../state/AppContext';
import type { RootProps } from '../navigation/types';

const BRAIN = { dx: -110, scale: 0.61 };
const WORD = { w: 213, h: 36, endDx: 48 };

/** Logo reveal: brain pops, slides left and the wordmark slides in beside it. */
export default function SplashScreen({ navigation }: RootProps<'Splash'>) {
  const { onboarded, user } = useApp();
  const pop = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const target = onboarded && user ? 'Main' : 'Onboarding';

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.delay(250),
      Animated.sequence([
        Animated.timing(pop, { toValue: 1.08, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver }),
        Animated.timing(pop, { toValue: 1, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver }),
      ]),
      Animated.parallel([
        Animated.timing(slide, { toValue: 1, duration: 650, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: nativeDriver }),
        Animated.timing(word, { toValue: 1, duration: 520, delay: 220, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }),
      ]),
      Animated.delay(750),
      Animated.timing(fade, { toValue: 0, duration: 250, useNativeDriver: nativeDriver }),
    ]);
    anim.start(({ finished }) => { if (finished) navigation.replace(target); });
    return () => anim.stop();
  }, [navigation, pop, slide, word, fade, target]);

  const brainStyle = {
    transform: [
      { translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, BRAIN.dx] }) },
      { scale: Animated.multiply(pop, slide.interpolate({ inputRange: [0, 1], outputRange: [1, BRAIN.scale] })) },
    ],
  };
  const wordStyle = {
    opacity: word,
    transform: [{ translateX: word.interpolate({ inputRange: [0, 1], outputRange: [WORD.endDx + 40, WORD.endDx] }) }],
  };

  return (
    <Animated.View style={[styles.root, { opacity: fade }]} onLayout={() => { ExpoSplash.hideAsync().catch(() => {}); }} accessibilityLabel="NeuroTrack">
      <LinearGradient colors={['#EEF1FF', '#EEF1FF', '#E3DCFF']} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.center}>
        <Animated.Image source={img.splashBrain} style={[styles.brain, brainStyle]} resizeMode="contain" />
        <Animated.Image source={img.splashWordmark} style={[styles.word, wordStyle]} resizeMode="contain" />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#EEF1FF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  brain: { width: 144, height: 132, position: 'absolute' },
  word: { width: WORD.w, height: WORD.h, position: 'absolute' },
});
