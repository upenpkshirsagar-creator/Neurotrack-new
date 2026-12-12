import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BrainMark from './BrainMark';
import { nativeDriver } from './ui';

export const GOLD = '#F5B400';
const GOLD_LIGHT = '#FFE58A';

/** The outline brain in glowing gold: a pulsing halo, a shimmer between two golds and twinkling sparkles. */
export default function GoldBrain({ size, sparkles = true }: { size: number; sparkles?: boolean }) {
  const glow = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
      Animated.timing(glow, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
    ]));
    const b = Animated.loop(Animated.timing(twinkle, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: nativeDriver }));
    a.start();
    b.start();
    return () => { a.stop(); b.stop(); };
  }, [glow, twinkle]);

  const halo = size * 1.25;
  const spark = (phase: number) => ({
    opacity: twinkle.interpolate({ inputRange: [0, phase, phase + 0.15, phase + 0.3, 1], outputRange: [0, 0, 1, 0, 0], extrapolate: 'clamp' }),
    transform: [{ scale: twinkle.interpolate({ inputRange: [0, phase, phase + 0.15, phase + 0.3, 1], outputRange: [0.4, 0.4, 1, 0.4, 0.4], extrapolate: 'clamp' }) }],
  });

  return (
    <View style={{ width: size, height: size * 0.92, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute', width: halo, height: halo, borderRadius: halo / 2, borderWidth: Math.max(1.5, size * 0.03), borderColor: GOLD_LIGHT,
          opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.7] }),
          transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }],
        }}
      />
      <BrainMark size={size} color={GOLD} />
      <Animated.View style={{ position: 'absolute', opacity: glow }}>
        <BrainMark size={size} color={GOLD_LIGHT} />
      </Animated.View>
      {sparkles && (
        <>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -size * 0.12, right: -size * 0.1 }, spark(0.05)]}>
            <Ionicons name="sparkles" size={size * 0.26} color={GOLD_LIGHT} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: -size * 0.06, left: -size * 0.14 }, spark(0.45)]}>
            <Ionicons name="star" size={size * 0.16} color={GOLD_LIGHT} />
          </Animated.View>
        </>
      )}
    </View>
  );
}
