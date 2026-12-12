import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, Easing, Image, NativeScrollEvent, NativeSyntheticEvent, Pressable, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import BrainBadge from '../../components/BrainBadge';
import { Button, nativeDriver } from '../../components/ui';
import { img } from '../../components/illustrations';
import { P } from '../pattern/palette';
import { useApp } from '../../state/AppContext';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

const HERO = ['#7C6CFF', P.indigo, '#3E2FD0'] as const;
const INK = '#141A3A';
const SUB = '#667085';
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** 0 → 1 when `active` becomes true; resets when the slide leaves so it replays on return. */
function useEnter(active: boolean, duration = 700, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      v.setValue(0);
      return;
    }
    const a = Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [active, duration, delay, v]);
  return v;
}

function useLoop(duration: number, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
      Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
    ]));
    a.start();
    return () => a.stop();
  }, [duration, delay, v]);
  return v;
}

/** Spring "pop" that plays each time the slide becomes active. */
function Pop({ active, delay = 0, style, children }: { active: boolean; delay?: number; style?: object; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      v.setValue(0);
      return;
    }
    const a = Animated.sequence([Animated.delay(delay), Animated.spring(v, { toValue: 1, speed: 12, bounciness: 9, useNativeDriver: nativeDriver })]);
    a.start();
    return () => a.stop();
  }, [active, delay, v]);
  return (
    <Animated.View style={[style, { opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }]}>
      {children}
    </Animated.View>
  );
}

// ---------- Slide 1: brain with orbiting skill cards ----------

const FLOATERS: { icon: React.ComponentProps<typeof Ionicons>['name']; color: string; x: number; y: number; d: number }[] = [
  { icon: 'flash', color: '#FFB400', x: -118, y: -70, d: 1600 },
  { icon: 'eye', color: '#2F6BFF', x: 104, y: -88, d: 1900 },
  { icon: 'extension-puzzle', color: '#13A889', x: -112, y: 70, d: 2100 },
  { icon: 'sparkles', color: '#F0507A', x: 110, y: 58, d: 1750 },
];

function Floater({ f, i, active }: { f: typeof FLOATERS[number]; i: number; active: boolean }) {
  const bob = useLoop(f.d, i * 180);
  return (
    <View style={[styles.floatWrap, { transform: [{ translateX: f.x }, { translateY: f.y }] }]}>
      <Pop active={active} delay={250 + i * 110}>
        <Animated.View style={[styles.floatCard, { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [-5, 5] }) }, { rotate: i % 2 ? '6deg' : '-6deg' }] }]}>
          <Ionicons name={f.icon} size={22} color={f.color} />
        </Animated.View>
      </Pop>
    </View>
  );
}

function BrainVisual({ active }: { active: boolean }) {
  const spin = useRef(new Animated.Value(0)).current;
  const breathe = useLoop(1400);
  useEffect(() => {
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 16000, easing: Easing.linear, useNativeDriver: nativeDriver }));
    a.start();
    return () => a.stop();
  }, [spin]);
  return (
    <View style={styles.visual}>
      <Animated.View style={[styles.ringSoft, { transform: [{ scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.06] }) }], opacity: breathe.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.25] }) }]} />
      <Animated.View style={{ position: 'absolute', transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <Svg width={200} height={200}>
          <Circle cx={100} cy={100} r={96} stroke="rgba(255,255,255,0.55)" strokeWidth={2} strokeDasharray="4 10" strokeLinecap="round" fill="none" />
          <Circle cx={100} cy={4} r={5} fill="#FFD34D" />
        </Svg>
      </Animated.View>
      <View style={styles.ringSolid} />
      <Pop active={active}>
        <Animated.View style={{ transform: [{ scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }}>
          <BrainBadge size={112} />
        </Animated.View>
      </Pop>
      {FLOATERS.map((f, i) => <Floater key={f.icon} f={f} i={i} active={active} />)}
    </View>
  );
}

// ---------- Slide 2: performance index card ----------

const LINE = 'M8 70 C 30 64, 42 52, 62 56 S 98 40, 116 42 S 150 22, 172 26 S 206 10, 224 8';
const LINE_LEN = 260;

function ProgressVisual({ active }: { active: boolean }) {
  const { t, list } = useT();
  const draw = useEnter(active, 1200, 250);
  const count = useEnter(active, 1100, 150);
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = count.addListener(({ value }) => setN(Math.round(value * 742)));
    return () => count.removeListener(id);
  }, [count]);
  const days = list('days.short');
  return (
    <View style={styles.visual}>
      <Pop active={active} style={styles.bpiCard}>
        <Text style={styles.cardKicker}>{t('ob.bpi')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
          <Text style={styles.bpiNum}>{n}</Text>
          <View style={styles.upChip}>
            <Ionicons name="trending-up" size={12} color="#0E9F63" />
            <Text style={styles.upText}> {t('ob.week')}</Text>
          </View>
        </View>
        <Svg width={232} height={80} style={{ marginTop: 6 }}>
          <Defs>
            <SvgGradient id="ln" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#9C90FF" />
              <Stop offset="1" stopColor={P.indigo} />
            </SvgGradient>
          </Defs>
          <AnimatedPath
            d={LINE}
            stroke="url(#ln)"
            strokeWidth={3.5}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${LINE_LEN} ${LINE_LEN}`}
            strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [LINE_LEN, 0] })}
          />
          <AnimatedCircle cx={224} cy={8} r={5} fill={P.indigo} stroke="#fff" strokeWidth={2} opacity={draw.interpolate({ inputRange: [0, 0.9, 1], outputRange: [0, 0, 1] })} />
        </Svg>
        <View style={styles.dayRow}>
          {days.map((d, i) => <Text key={i} style={[styles.dayTxt, i === 6 && { color: P.indigo, fontWeight: '700' }]}>{d}</Text>)}
        </View>
      </Pop>
      <Pop active={active} delay={500} style={[styles.chipFloat, { top: 6, left: 6 }]}>
        <Ionicons name="flame" size={14} color="#FF7A1A" />
        <Text style={styles.chipFloatText}> {t('ob.streak7')}</Text>
      </Pop>
      <Pop active={active} delay={650} style={[styles.trophy, { top: 0, right: 14 }]}>
        <Ionicons name="trophy" size={22} color="#FFB400" />
      </Pop>
      <Pop active={active} delay={800} style={[styles.goalCard, { bottom: -18, right: 0 }]}>
        <Text style={styles.goalLabel}>{t('ob.goal')}</Text>
        <Text style={styles.goalVal}>{t('ob.goalOf')}</Text>
        <View style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>
          {Array.from({ length: 7 }, (_, i) => (
            <View key={i} style={[styles.goalDot, i < 5 && { backgroundColor: P.indigo }]} />
          ))}
        </View>
      </Pop>
    </View>
  );
}

// ---------- Slide 3: cognitive profile ----------

const PROFILE = [
  { key: 'ob.memory', v: 82, c: '#7C6CFF' },
  { key: 'ob.speed', v: 74, c: '#2F6BFF' },
  { key: 'ob.focus', v: 68, c: '#13A889' },
  { key: 'ob.flex', v: 59, c: '#FF8A3D' },
  { key: 'ob.problem', v: 77, c: '#F0507A' },
];

function Bar({ v, c, active, i }: { v: number; c: string; active: boolean; i: number }) {
  const w = useEnter(active, 800, 250 + i * 120);
  return (
    <View style={styles.barTrack}>
      <Animated.View style={[styles.barFill, { backgroundColor: c, width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${v}%`] }) }]} />
    </View>
  );
}

function ProfileVisual({ active }: { active: boolean }) {
  const { t } = useT();
  return (
    <View style={styles.visual}>
      <Pop active={active} style={styles.profileCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <BrainBadge size={34} />
          <View style={{ marginLeft: 10 }}>
            <Text style={styles.profileTitle}>{t('ob.profile')}</Text>
            <Text style={styles.profileSub}>{t('ob.based')}</Text>
          </View>
        </View>
        <View style={{ marginTop: 10, gap: 8 }}>
          {PROFILE.map((p, i) => (
            <View key={p.key}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={styles.barLabel}>{t(p.key)}</Text>
                <Text style={styles.barVal}>{p.v}</Text>
              </View>
              <Bar v={p.v} c={p.c} active={active} i={i} />
            </View>
          ))}
        </View>
      </Pop>
      <Pop active={active} delay={950} style={[styles.chipFloat, { top: -6, right: -6 }]}>
        <Ionicons name="ribbon" size={14} color={P.indigo} />
        <Text style={styles.chipFloatText}> {t('ob.top')}</Text>
      </Pop>
      <Pop active={active} delay={1150} style={styles.freePill}>
        <Ionicons name="timer-outline" size={14} color="#fff" />
        <Text style={styles.freeText}> {t('ob.free')}</Text>
      </Pop>
    </View>
  );
}

// ---------- Screen ----------

const SLIDES = [
  { title: 'ob.t1', body: 'ob.b1', cta: 'ob.cta1', Visual: BrainVisual },
  { title: 'ob.t2', body: 'ob.b2', cta: 'ob.cta2', Visual: ProgressVisual },
  { title: 'ob.t3', body: 'ob.b3', cta: 'ob.cta3', Visual: ProfileVisual },
];

export default function OnboardingScreen({ navigation }: RootProps<'Onboarding'>) {
  const { t } = useT();
  const { continueAsGuest, completeOnboarding } = useApp();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [footerH, setFooterH] = useState(180);
  const scrollX = useRef(new Animated.Value(0)).current;
  const ref = useRef<ScrollViewRef>(null);
  const last = index === SLIDES.length - 1;

  const goTo = (i: number) => {
    setIndex(i);
    ref.current?.scrollTo({ x: i * width, animated: true });
  };

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(i);
  };

  const start = () => {
    continueAsGuest();
    navigation.reset({ index: 0, routes: [{ name: 'Main', params: { screen: 'Home' } }] });
  };

  const next = () => (last ? start() : goTo(index + 1));

  const signIn = () => {
    completeOnboarding();
    navigation.navigate('Phone');
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <LinearGradient colors={HERO} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[styles.glow, { top: -60, right: -70 }]} />
      <View style={[styles.glow, { top: 220, left: -90, width: 180, height: 180 }]} />

      <SafeAreaView edges={['top']} style={styles.topBar}>
        <View style={styles.logoRow}>
          <Image source={img.logoMark} style={{ width: 30, height: 28, tintColor: '#fff' }} resizeMode="contain" />
          <Text style={styles.logoText}>NeuroTrack</Text>
        </View>
        {!last && (
          <Pressable onPress={() => goTo(SLIDES.length - 1)} style={({ pressed }) => [styles.skip, pressed && { opacity: 0.7 }]} hitSlop={8} accessibilityRole="button">
            <Text style={styles.skipText}>{t('ob.skip')}</Text>
          </Pressable>
        )}
      </SafeAreaView>

      <Animated.ScrollView
        ref={ref as never}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: nativeDriver })}
        onMomentumScrollEnd={onEnd}
        style={{ flex: 1 }}
      >
        {SLIDES.map((s, i) => {
          const range = [(i - 1) * width, i * width, (i + 1) * width];
          const visualStyle = {
            opacity: scrollX.interpolate({ inputRange: range, outputRange: [0, 1, 0], extrapolate: 'clamp' }),
            transform: [
              { translateX: scrollX.interpolate({ inputRange: range, outputRange: [width * 0.35, 0, -width * 0.35], extrapolate: 'clamp' }) },
              { scale: scrollX.interpolate({ inputRange: range, outputRange: [0.85, 1, 0.85], extrapolate: 'clamp' }) },
            ],
          };
          const textStyle = {
            opacity: scrollX.interpolate({ inputRange: range, outputRange: [0, 1, 0], extrapolate: 'clamp' }),
            transform: [{ translateX: scrollX.interpolate({ inputRange: range, outputRange: [60, 0, -60], extrapolate: 'clamp' }) }],
          };
          return (
            <View key={s.title} style={{ width, flex: 1 }}>
              <Animated.View style={[styles.heroArea, visualStyle]}>
                <s.Visual active={index === i} />
              </Animated.View>
              <View style={styles.sheetTop}>
                <Animated.View style={textStyle}>
                  <Text style={styles.title}>{t(s.title)}</Text>
                  <Text style={styles.body}>{t(s.body)}</Text>
                </Animated.View>
              </View>
            </View>
          );
        })}
      </Animated.ScrollView>

      <View pointerEvents="box-none" style={[styles.dots, { bottom: footerH + SHEET_H - 34 }]}>
          {SLIDES.map((s, i) => {
            const range = [(i - 1) * width, i * width, (i + 1) * width];
            return (
              <Pressable key={s.title} onPress={() => goTo(i)} hitSlop={6} accessibilityLabel={`Slide ${i + 1}`}>
                <Animated.View
                  style={[styles.dot, {
                    opacity: scrollX.interpolate({ inputRange: range, outputRange: [0.35, 1, 0.35], extrapolate: 'clamp' }),
                    transform: [{ scaleX: scrollX.interpolate({ inputRange: range, outputRange: [1, 2.6, 1], extrapolate: 'clamp' }) }],
                  }]}
                />
              </Pressable>
            );
          })}
      </View>

      <SafeAreaView edges={['bottom']} style={styles.footer} onLayout={(e) => setFooterH(e.nativeEvent.layout.height)}>
        <Button title={t(SLIDES[index].cta)} variant="purple" arrow onPress={next} style={{ backgroundColor: P.indigo, alignSelf: 'stretch' }} />
        <View style={styles.signRow}>
          <Text style={styles.signText}>{t('ob.have')} </Text>
          <Pressable onPress={signIn} hitSlop={8}>
            <Text style={styles.signLink}>{t('ob.signIn')}</Text>
          </Pressable>
        </View>
        <Text style={[styles.terms, !last && { opacity: 0 }]}>{t('ob.terms')}</Text>
      </SafeAreaView>
    </View>
  );
}

type ScrollViewRef = { scrollTo: (o: { x: number; animated: boolean }) => void };

const SHEET_H = 200;

const card = {
  backgroundColor: '#fff',
  shadowColor: '#1D1270',
  shadowOpacity: 0.18,
  shadowRadius: 20,
  shadowOffset: { width: 0, height: 10 },
  elevation: 8,
} as const;

const styles = StyleSheet.create({
  glow: { position: 'absolute', width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(255,255,255,0.08)' },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
  logoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  logoText: { color: '#fff', fontSize: 18, fontWeight: '700', marginLeft: 8, letterSpacing: -0.2 },
  skip: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 16, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  skipText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  heroArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 70 },
  visual: { width: 300, height: 260, alignItems: 'center', justifyContent: 'center' },
  ringSoft: { position: 'absolute', width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(255,255,255,0.18)' },
  ringSolid: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  floatWrap: { position: 'absolute' },
  floatCard: { ...card, width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sheetTop: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 24, paddingTop: 50, height: SHEET_H },
  title: { fontSize: 26, fontWeight: '800', color: INK, textAlign: 'center', letterSpacing: -0.4, lineHeight: 32 },
  body: { fontSize: 15, color: SUB, textAlign: 'center', marginTop: 10, lineHeight: 22 },
  footer: { backgroundColor: '#fff', paddingHorizontal: 24, paddingBottom: 8 },
  dots: { position: 'absolute', left: 0, right: 0, zIndex: 3, flexDirection: 'row', justifyContent: 'center', gap: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: P.indigo },
  signRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 14 },
  signText: { color: SUB, fontSize: 14 },
  signLink: { color: P.indigo, fontSize: 14, fontWeight: '700' },
  terms: { color: '#98A2B3', fontSize: 11, textAlign: 'center', marginTop: 10, lineHeight: 15 },
  cardKicker: { fontSize: 10, fontWeight: '700', color: '#98A2B3', letterSpacing: 1 },
  bpiCard: { ...card, width: 264, borderRadius: 22, padding: 16 },
  bpiNum: { fontSize: 34, fontWeight: '800', color: INK, letterSpacing: -1, minWidth: 70 },
  upChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E7F8EF', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 10 },
  upText: { color: '#0E9F63', fontSize: 11, fontWeight: '700' },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginTop: 2 },
  dayTxt: { fontSize: 10, color: '#98A2B3', width: 14, textAlign: 'center' },
  chipFloat: { ...card, position: 'absolute', flexDirection: 'row', alignItems: 'center', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  chipFloatText: { fontSize: 12, fontWeight: '700', color: INK },
  trophy: { ...card, position: 'absolute', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF7DB' },
  goalCard: { ...card, position: 'absolute', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 9 },
  goalLabel: { fontSize: 10, color: '#98A2B3', fontWeight: '600' },
  goalVal: { fontSize: 13, color: INK, fontWeight: '800', marginTop: 1 },
  goalDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#E5E1FA' },
  freePill: { position: 'absolute', bottom: -22, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  freeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  profileCard: { ...card, width: 270, borderRadius: 22, padding: 16 },
  profileTitle: { fontSize: 14, fontWeight: '800', color: INK },
  profileSub: { fontSize: 11, color: '#98A2B3', marginTop: 1 },
  barLabel: { fontSize: 12, color: '#475467', fontWeight: '600' },
  barVal: { fontSize: 12, color: INK, fontWeight: '800' },
  barTrack: { height: 7, borderRadius: 4, backgroundColor: '#F0F1F7', marginTop: 4, overflow: 'hidden' },
  barFill: { height: 7, borderRadius: 4 },
});
