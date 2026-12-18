import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { useFocusEffect } from '@react-navigation/native';
import { colors, ctaShadow } from '../../theme';
import { FadeIn, nativeDriver } from '../../components/ui';
import GameIcon from '../../components/GameIcon';
import BrainBadge from '../../components/BrainBadge';
import { Game, GAMES } from '../../data/games';
import {
  dayKey, dayStreak, GameStats, loadGameStats, loadPlayDays,
} from '../../data/gameStats';
import { useApp, firstName } from '../../state/AppContext';
import { LANGS, useT } from '../../i18n';
import type { TabProps } from '../../navigation/types';

const INK = '#101536';
const SUB = '#667085';
// Ordered so any 5 in a row mix skills (never more than 2 language games).
const POOL = ['pattern', 'oddone', 'colorclash', 'sentence', 'echo', 'wordsearch', 'pairs', 'numberorder'];
const PLAN_SIZE = 5;

const CARD = {
  backgroundColor: '#fff', shadowColor: '#1F3A8A', shadowOpacity: 0.08, shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 }, elevation: 3,
};

/** Segmented progress ring with the breathing brain badge in the middle. */
/** Segmented ring (one flat segment per game) around the brain badge. */
function WorkoutRing({ done, total, size = 164 }: { done: number; total: number; size?: number }) {
  const sw = Math.round(size * 0.13);
  const r = (size - sw) / 2;
  const circ = 2 * Math.PI * r;
  const gapDeg = 3;
  const seg = ((360 / total - gapDeg) / 360) * circ;
  const breathe = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breathe, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
      Animated.timing(breathe, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [breathe]);
  const inner = size * 0.58;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {Array.from({ length: total }).map((_, i) => (
          <Circle
            key={i}
            cx={size / 2} cy={size / 2} r={r}
            stroke={i < done ? colors.primary : '#E9ECF2'}
            strokeWidth={sw} strokeLinecap="butt" fill="none"
            strokeDasharray={`${seg} ${circ - seg}`}
            rotation={-90 - 360 / total / 2 + i * (360 / total) + gapDeg / 2}
            origin={`${size / 2}, ${size / 2}`}
          />
        ))}
      </Svg>
      <Animated.View style={{ transform: [{ scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] }}>
        <BrainBadge size={inner} trophy={done >= total} />
      </Animated.View>
    </View>
  );
}

export default function HomeScreen({ navigation }: TabProps<'Home'>) {
  const { t, list, lang, setLang } = useT();
  const { user, memoryResults, speechResults } = useApp();
  const [stats, setStats] = useState<GameStats>({});
  const [days, setDays] = useState<string[]>([]);
  const [langOpen, setLangOpen] = useState(false);

  useFocusEffect(useCallback(() => {
    loadGameStats().then(setStats);
    loadPlayDays().then(setDays);
  }, []));

  const now = new Date();
  const today = dayKey(now);
  const name = firstName(user);

  // Daily plan rotates through the pool by day of year.
  const doy = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  const plan = Array.from({ length: PLAN_SIZE }, (_, i) => i).map((i) => GAMES.find((g) => g.id === POOL[(doy + i) % POOL.length])!) as Game[];
  const isDone = (g: Game) => !!stats[g.id] && dayKey(new Date(stats[g.id].lastPlayed)) === today;
  const doneCount = plan.filter(isDone).length;
  const total = plan.length;
  const next = plan.find((g) => !isDone(g)) ?? plan[0];

  const testDays = [...memoryResults, ...speechResults].map((r) => dayKey(new Date(r.date)));
  const allDays = new Set([...days, ...testDays]);
  const streak = dayStreak([...allDays]);
  const tips = list('home.tips');
  const tip = tips[(now.getDate() + now.getMonth() * 31) % Math.max(1, tips.length)];
  const dateStr = `${list('days.long')[now.getDay()]}, ${now.getDate()} ${list('months')[now.getMonth()]}`;
  const allDone = doneCount >= total;

  const openGame = (g: Game) => (g.route ? navigation.navigate(g.route) : navigation.navigate('GameDetail', { id: g.id }));


  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F2F5FF' }} edges={['top']}>
      <LinearGradient colors={['#E4ECFF', '#F2F5FF', '#F7F8FC']} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => navigation.navigate('Streak')}
            style={({ pressed }) => [styles.chip, pressed && { transform: [{ scale: 0.96 }] }]}
            accessibilityRole="button"
            accessibilityLabel={t('home.streakChip', { n: streak })}
          >
            <View style={[styles.chipIcon, { backgroundColor: '#FFF1E6' }]}>
              <Ionicons name="flame" size={16} color="#FF7A1A" />
            </View>
            <Text style={styles.chipText}>{streak}</Text>
            <Ionicons name="chevron-forward" size={14} color="#667085" style={{ marginLeft: 4 }} />
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable style={styles.round} onPress={() => setLangOpen(true)} accessibilityLabel="Language" hitSlop={6}>
            <Ionicons name="language" size={20} color="#475467" />
          </Pressable>
        </View>

        <FadeIn>
          <Text style={styles.hi}>{name ? t('home.hi', { name }) : t('home.hiThere')}</Text>
          <Text style={styles.date}>{dateStr}</Text>
        </FadeIn>



        <FadeIn delay={100} style={styles.workout}>
          <WorkoutRing done={doneCount} total={total} />
          <Text style={styles.wTitle}>{t('home.workout')}</Text>
          <Text style={styles.wSub}>{t('home.gamesN', { n: total })}</Text>
          {allDone && (
            <View style={styles.celebrate}>
              <Ionicons name="sparkles" size={16} color="#0E9F63" />
              <Text style={styles.celebrateText}>{t('home.celebrate')}</Text>
            </View>
          )}
          <Pressable
            onPress={() => openGame(next)}
            accessibilityRole="button"
            style={({ pressed }) => ({ alignSelf: 'center', transform: [{ scale: pressed ? 0.97 : 1 }] })}
          >
            <View style={styles.startBtn}>
              <Text style={styles.startText}>
                {doneCount === 0 ? t('home.start') : allDone ? t('home.allDone') : t('home.continue', { done: doneCount, total })}
              </Text>
              <Ionicons name="arrow-forward" size={19} color="#fff" />
            </View>
          </Pressable>

          <View style={styles.exSep} />
          <View style={styles.cards}>
          {plan.map((g, i) => {
            const done = isDone(g);
            return (
              <FadeIn key={g.id} delay={140 + i * 45} from={10}>
                <Pressable
                  onPress={() => openGame(g)}
                  unstable_pressDelay={120}
                  style={({ pressed }) => [styles.card, i > 0 && styles.cardDivider, pressed && styles.cardPressed]}
                  accessibilityRole="button"
                  accessibilityLabel={t(`game.${g.id}.title`)}
                >
                  <View style={done && { opacity: 0.55 }}><GameIcon id={g.id} size={64} /></View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.cardTitle, done && { color: SUB }]}>{t(`game.${g.id}.title`)}</Text>
                    <Text style={styles.cardDesc} numberOfLines={2}>{t(`game.${g.id}.desc`)}</Text>
                    {done && (
                      <View style={styles.doneTag}>
                        <Ionicons name="checkmark" size={12} color="#fff" />
                        <Text style={styles.doneText}>{t('home.doneTag')}</Text>
                      </View>
                    )}
                  </View>
                </Pressable>
              </FadeIn>
            );
          })}
          </View>
        </FadeIn>


        <FadeIn delay={200}>
          <View style={styles.tip}>
            <View style={styles.tipIcon}><Ionicons name="bulb" size={20} color="#F5A400" /></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.tipTitle}>{t('home.tip')}</Text>
              <Text style={styles.tipBody}>{tip}</Text>
            </View>
          </View>
        </FadeIn>

      </ScrollView>

      <Modal visible={langOpen} transparent animationType="fade" onRequestClose={() => setLangOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setLangOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>{t('prof.language')}</Text>
            {LANGS.map((l) => {
              const on = l.key === lang;
              return (
                <Pressable key={l.key} onPress={() => { setLang(l.key); setLangOpen(false); }} style={[styles.langRow, on && styles.langOn]}>
                  <Text style={[styles.langText, on && { color: colors.primary }]}>{l.label}</Text>
                  {on && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28, maxWidth: 520, width: '100%', alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 64 },
  chip: { ...CARD, flexDirection: 'row', alignItems: 'center', borderRadius: 22, paddingLeft: 5, paddingRight: 12, height: 42, shadowOpacity: 0.06 },
  chipIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 16, fontWeight: '700', color: INK, marginLeft: 7 },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.45)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  hi: { fontSize: 32, fontWeight: '800', color: INK, letterSpacing: -0.8, marginTop: 8 },
  date: { fontSize: 15, color: SUB, marginTop: 4 },
  workout: { ...CARD, borderRadius: 28, padding: 20, marginTop: 18, alignItems: 'center' },
  wTitle: { fontSize: 26, fontWeight: '800', color: INK, marginTop: 14, letterSpacing: -0.5, textAlign: 'center' },
  wSub: { fontSize: 15, color: SUB, marginTop: 4 },
  celebrate: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E7F8EF', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, marginTop: 12 },
  celebrateText: { flexShrink: 1, color: '#0E7A4D', fontSize: 13, fontWeight: '600' },
  startBtn: {
    ...ctaShadow, backgroundColor: colors.cta,
    height: 48, minWidth: 200, paddingHorizontal: 32, borderRadius: 999, marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  startText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  exSep: { alignSelf: 'stretch', height: 1, backgroundColor: '#ECEFF5', marginTop: 22, marginBottom: 6 },
  cards: { alignSelf: 'stretch' },
  card: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 4 },
  cardDivider: { borderTopWidth: 1, borderTopColor: '#F0F2F7' },
  cardPressed: { backgroundColor: '#F5F8FF' },
  cardTitle: { fontSize: 17, fontWeight: '600', color: INK },
  cardDesc: { fontSize: 13, lineHeight: 18, color: '#667085', marginTop: 4 },
  doneTag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 3, backgroundColor: '#12B76A', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3, marginTop: 6 },
  doneText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  tip: { ...CARD, flexDirection: 'row', alignItems: 'center', borderRadius: 20, padding: 16, marginTop: 14, shadowOpacity: 0.05, backgroundColor: '#FFFBEB' },
  tipIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF1C2', alignItems: 'center', justifyContent: 'center' },
  tipTitle: { fontSize: 13, fontWeight: '700', color: '#B45309' },
  tipBody: { fontSize: 14, lineHeight: 20, color: '#344054', marginTop: 3 },
  backdrop: { flex: 1, backgroundColor: 'rgba(16,21,54,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 34 },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: INK, marginBottom: 12 },
  langRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 56, borderRadius: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: '#EEF0F6', marginTop: 8 },
  langOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  langText: { fontSize: 17, fontWeight: '600', color: INK },
});
