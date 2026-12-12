import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Easing, Image, Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '../theme';
import { img } from './illustrations';

// ---------- Layout ----------

export function Screen({
  children, scroll, style, bg = colors.bg, padded = true, edges = ['top', 'bottom'],
}: {
  children: React.ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle>; bg?: string; padded?: boolean;
  edges?: ('top' | 'bottom')[];
}) {
  const inner = [padded && { paddingHorizontal: 20 }, style];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={edges}>
      <View style={styles.frame}>
        {scroll ? (
          <ScrollView contentContainerStyle={[{ paddingBottom: 24 }, inner]} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, inner]}>{children}</View>
        )}
      </View>
    </SafeAreaView>
  );
}

export function Header({
  title, onBack, right, backIcon = 'chevron-back',
}: { title?: string; onBack?: () => void; right?: React.ReactNode; backIcon?: 'chevron-back' | 'close' }) {
  return (
    <View style={styles.header}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        {onBack && (
          <Pressable onPress={onBack} hitSlop={12} style={{ marginRight: 8 }} accessibilityLabel="Back">
            <Ionicons name={backIcon} size={22} color={colors.text} />
          </Pressable>
        )}
        {!!title && <Text style={styles.headerTitle}>{title}</Text>}
      </View>
      {right}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

// ---------- Controls ----------

type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'purple';

export function Button({
  title, onPress, variant = 'primary', arrow, loading, disabled, style,
}: {
  title: string; onPress?: () => void; variant?: ButtonVariant; arrow?: boolean; loading?: boolean;
  disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const filled = variant === 'primary' || variant === 'purple';
  const bg = variant === 'primary' ? colors.primary : variant === 'purple' ? colors.purple : 'transparent';
  const fg = filled ? '#fff' : colors.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        variant === 'outline' && { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#fff' },
        variant === 'ghost' && { height: 40 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[styles.btnText, { color: fg }]}>{title}</Text>
          {arrow && <Ionicons name="arrow-forward" size={18} color={fg} style={{ marginLeft: 8 }} />}
        </View>
      )}
    </Pressable>
  );
}

export function ProgressBar({ value, color = colors.primary, track = colors.border, height = 4 }: {
  value: number; color?: string; track?: string; height?: number;
}) {
  return (
    <View style={{ height, backgroundColor: track, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height, backgroundColor: color, borderRadius: height }} />
    </View>
  );
}

export function Pill({ icon, text, style, textStyle }: {
  icon?: keyof typeof Ionicons.glyphMap; text: string; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={[styles.pill, style]}>
      {icon && <Ionicons name={icon} size={14} color={colors.text} style={{ marginRight: 6 }} />}
      <Text style={[{ fontSize: 13, color: colors.text, fontWeight: '500' }, textStyle]}>{text}</Text>
    </View>
  );
}

export function Logo({ size = 18 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Image source={img.logoMark} style={{ width: size * 2, height: size * 1.9 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      <Text style={{ fontSize: size, fontWeight: '600', marginLeft: 6, color: '#1B2559', letterSpacing: -0.2 }}>
        Neuro<Text style={{ color: '#2D7FF9' }}>Track</Text>
      </Text>
    </View>
  );
}

// ---------- Hooks / helpers ----------

/** Countdown that calls onEnd once when it reaches zero. */
export function useCountdown(seconds: number, running: boolean, onEnd?: () => void, resetKey: unknown = 0) {
  const [left, setLeft] = useState(seconds);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  useEffect(() => setLeft(seconds), [seconds, resetKey]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          clearInterval(t);
          setTimeout(() => endRef.current?.(), 0);
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, resetKey]);
  return left;
}

export const nativeDriver = Platform.OS !== 'web';

export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return 'Good Morning';
  if (h >= 17) return 'Good Evening';
  return 'Good Afternoon';
}

/** Fades and slides children up on mount. */
export function FadeIn({ delay = 0, children, style, from = 14 }: { delay?: number; children: React.ReactNode; style?: StyleProp<ViewStyle>; from?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  header: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 16, fontWeight: '500', color: colors.text },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, ...shadow },
  btn: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  btnText: { fontSize: 16, fontWeight: '600' },
  pill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
});
