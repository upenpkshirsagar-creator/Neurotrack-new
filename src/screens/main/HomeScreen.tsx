import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { useFocusEffect } from '@react-navigation/native';
import { colors } from '../../theme';
import { FadeIn, nativeDriver } from '../../components/ui';
import GameIcon from '../../components/GameIcon';
import BrainBadge from '../../components/BrainBadge';
import { Game, GAMES } from '../../data/games';
import {
  dayKey, dayStreak, gameSkillScore, GameStats, loadGameStats, loadPlayDays, loadPlayLog, PlayLogEntry, weekDays,
} from '../../data/gameStats';
import { useApp, DEFAULT_NAME } from '../../state/AppContext';
import { LANGS, useT } from '../../i18n';
import type { TabProps } from '../../navigation/types';

const INK = '#101536';
const SUB = '#667085';
const POOL = ['pattern', 'colorclash', 'numberorder', 'echo'];
const MINUTES: Record<string, number> = { pattern: 2, colorclash: 1, numberorder: 3, echo: 2 };
const CARD = {
  backgroundColor: '#fff', shadowColor: '#1F3A8A', shadowOpacity: 0.08, shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 }, elevation: 3,
};

/** Segmented progress ring with the breathing brain badge in the middle. */
function WorkoutRing({ done, total, size = 200 }: { done: number; total: number; size?: number }) {
  const r = (size - 14) / 2;
  const circ = 2 * Math.PI * r;
  const seg = ((360 / total - 16) / 360) * circ;
  const breathe = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breathe, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
      Animated.timing(breathe, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [breathe]);
  const inner = size * 0.62;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {Array.from({ length: total }).map((_, i) => (
          <Circle
            key={i}
            cx={size / 2} cy={size / 2} r={r}
            stroke={i < done ? colors.primary : '#E3E8F3'}
            strokeWidth={14} strokeLinecap="round" fill="none"
            strokeDasharray={`${seg} ${circ - seg}`}
            rotation={-90 + i * (360 / total) + 8}
            origin={`${size / 2}, ${size / 2}`}
          />
        ))}
      </Svg>
      <Animated.View style={{ transform: [{ scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) }] }}>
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
  const [log, setLog] = useState<PlayLogEntry[]>([]);
  const [langOpen, setLangOpen] = useState(false);

  useFocusEffect(useCallback(() => {
    loadGameStats().then(setStats);
    loadPlayDays().then(setDays);
    loadPlayLog().then(setLog);
  }, []));

  const now = new Date();
  const today = dayKey(now);
  const name = user && user.provider !== 'guest' && user.name ? user.name.split(' ')[0] : DEFAULT_NAME;

  // Daily plan rotates through the pool by day of year.
  const doy = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  const plan = [0, 1, 2].map((i) => GAMES.find((g) => g.id === POOL[(doy + i) % POOL.length])!) as Game[];
  const isDone = (g: Game) => !!stats[g.id] && dayKey(new Date(stats[g.id].lastPlayed)) === today;
  const doneCount = plan.filter(isDone).length;
  const total = plan.length;
  const next = plan.find((g) => !isDone(g)) ?? plan[0];
  const minutes = plan.reduce((s, g) => s + (MINUTES[g.id] ?? 2), 0);

  const testDays = [...memoryResults, ...speechResults].map((r) => dayKey(new Date(r.date)));
  const allDays = new Set([...days, ...testDays]);
  const streak = dayStreak([...allDays]);
  const week = weekDays(now);
  const gamesThisWeek = log.filter((l) => week.includes(l.d)).length + testDays.filter((d) => week.includes(d)).length;
  const activeDays = week.filter((d) => allDays.has(d)).length;
  const best = GAMES.map((g) => ({ g, s: gameSkillScore(g.id, stats[g.id]) }))
    .filter((x) => x.s !== null)
    .sort((a, b) => (b.s as number) - (a.s as number))[0];
  const tips = list('home.tips');
  const tip = tips[(now.getDate() + now.getMonth() * 31) % Math.max(1, tips.length)];
  const dateStr = `${list('days.long')[now.getDay()]}, ${now.getDate()} ${list('months')[now.getMonth()]}`;
  const allDone = doneCount >= total;

  const openGame = (g: Game) => (g.route ? navigation.navigate(g.route) : navigation.navigate('GameDetail', { id: g.id }));

  const tiles = [
    { key: 'lane', title: t('home.lane'), desc: t('home.laneDesc'), icon: 'game-controller' as const, color: '#6D3FF0', soft: '#F1ECFE', go: () => navigation.navigate('Test') },
    { key: 'progress', title: t('home.progress'), desc: t('home.progressDesc'), icon: 'stats-chart' as const, color: '#F59E0B', soft: '#FFF4E6', go: () => navigation.navigate('Insights') },
    { key: 'memories', title: t('home.memories'), desc: t('home.memoriesDesc'), icon: 'images' as const, color: '#16A870', soft: '#EAFBF3', go: () => navigation.navigate('ComingSoon', { title: t('home.memories') }) },
    { key: 'family', title: t('home.family'), desc: t('home.familyDesc'), icon: 'people' as const, color: '#2D7FF9', soft: '#EAF3FF', go: () => navigation.navigate('ComingSoon', { title: t('home.family') }) },
  ];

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
            <Ionicons name="chevron-forward" size={14} color="#98A2B3" style={{ marginLeft: 4 }} />
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable style={styles.round} onPress={() => setLangOpen(true)} accessibilityLabel="Language" hitSlop={6}>
            <Ionicons name="language" size={20} color={INK} />
          </Pressable>
          <Pressable style={styles.round} onPress={() => navigation.navigate('ComingSoon', { title: 'Notifications' })} accessibilityLabel="Notifications" hitSlop={6}>
            <Ionicons name="notifications-outline" size={21} color={INK} />
            <View style={styles.badge} />
          </Pressable>
        </View>

        <FadeIn>
          <Text style={styles.hi}>{t('home.hi', { name })}</Text>
          <Text style={styles.date}>{dateStr}</Text>
        </FadeIn>

        <FadeIn delay={60} style={styles.workout}>
          <WorkoutRing done={doneCount} total={total} />
          <Text style={styles.wTitle}>{t('home.workout')}</Text>
          <Text style={styles.wSub}>{t('home.gamesN', { n: total })}{'  •  '}{t('home.minutes', { n: minutes })}</Text>
          {allDone && (
            <View style={styles.celebrate}>
              <Ionicons name="sparkles" size={16} color="#0E9F63" />
              <Text style={styles.celebrateText}>{t('home.celebrate')}</Text>
            </View>
          )}
          <Pressable
            onPress={() => openGame(next)}
            accessibilityRole="button"
            style={({ pressed }) => ({ alignSelf: 'stretch', transform: [{ scale: pressed ? 0.98 : 1 }] })}
          >
            <LinearGradient colors={['#3D84FF', colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.startBtn}>
              <Text style={styles.startText}>
                {doneCount === 0 ? t('home.start') : allDone ? t('home.allDone') : t('home.continue', { done: doneCount, total })}
              </Text>
              <Ionicons name="arrow-forward" size={19} color="#fff" />
            </LinearGradient>
          </Pressable>

          <Text style={styles.exTitle}>{t('home.today')}</Text>
          {plan.map((g, i) => {
            const done = isDone(g);
            return (
              <Pressable
                key={g.id}
                onPress={() => openGame(g)}
                style={({ pressed }) => [styles.exRow, i > 0 && styles.exDivider, pressed && { opacity: 0.7 }]}
                accessibilityRole="button"
                accessibilityLabel={t(`game.${g.id}.title`)}
              >
                <View style={[styles.exIconWrap, done && { opacity: 0.55 }]}><GameIcon id={g.id} size={48} /></View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={[styles.exName, done && { color: SUB }]}>{t(`game.${g.id}.title`)}</Text>
                  <Text style={styles.exSkill}>{t(`skill.${g.skill}`).toUpperCase()}{'  •  '}{t('home.minutes', { n: MINUTES[g.id] ?? 2 })}</Text>
                </View>
                {done ? (
                  <View style={styles.doneTag}>
                    <Ionicons name="checkmark" size={14} color="#fff" />
                    <Text style={styles.doneText}>{t('home.doneTag')}</Text>
                  </View>
                ) : (
                  <View style={styles.exGo}><Ionicons name="play" size={13} color={colors.primary} /></View>
                )}
              </Pressable>
            );
          })}
        </FadeIn>

        <FadeIn delay={100}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>{t('home.week')}</Text>
            <Pressable onPress={() => navigation.navigate('Insights')} hitSlop={8} style={styles.link}>
              <Text style={styles.linkText}>{t('home.seeInsights')}</Text>
              <Ionicons name="arrow-forward" size={15} color={colors.primary} />
            </Pressable>
          </View>
          <View style={styles.weekRow}>
            <View style={styles.weekCard}>
              <Ionicons name="game-controller-outline" size={20} color={colors.primary} />
              <Text style={styles.weekVal}>{gamesThisWeek}</Text>
              <Text style={styles.weekLabel}>{t('home.gamesPlayed')}</Text>
            </View>
            <View style={styles.weekCard}>
              <Ionicons name="calendar-outline" size={20} color="#16A870" />
              <Text style={styles.weekVal}>{activeDays}<Text style={styles.weekOf}>/7</Text></Text>
              <Text style={styles.weekLabel}>{t('home.activeDays')}</Text>
            </View>
            <View style={styles.weekCard}>
              <Ionicons name="ribbon-outline" size={20} color="#F59E0B" />
              <Text style={[styles.weekVal, { fontSize: 15, marginTop: 12, marginBottom: 3 }]} numberOfLines={1}>
                {best ? t(`skill.${best.g.skill}`) : '–'}
              </Text>
              <Text style={styles.weekLabel}>{t('home.bestSkill')}</Text>
            </View>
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

        <FadeIn delay={280}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>{t('home.explore')}</Text>
            <Pressable onPress={() => navigation.navigate('Test')} hitSlop={8} style={styles.link}>
              <Text style={styles.linkText}>{t('home.seeAll')}</Text>
              <Ionicons name="arrow-forward" size={15} color={colors.primary} />
            </Pressable>
          </View>
          <View style={styles.grid}>
            {tiles.map((tile) => (
              <Pressable
                key={tile.key}
                onPress={tile.go}
                style={({ pressed }) => [styles.tile, pressed && { transform: [{ scale: 0.97 }] }]}
                accessibilityRole="button"
                accessibilityLabel={tile.title}
              >
                <View style={[styles.tileIcon, { backgroundColor: tile.soft }]}>
                  <Ionicons name={tile.icon} size={22} color={tile.color} />
                </View>
                <Text style={styles.tileTitle}>{tile.title}</Text>
                <Text style={styles.tileDesc}>{tile.desc}</Text>
              </Pressable>
            ))}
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
  round: { ...CARD, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.06 },
  badge: { position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: '#FF4D6D', borderWidth: 1.5, borderColor: '#fff' },
  hi: { fontSize: 32, fontWeight: '800', color: INK, letterSpacing: -0.8, marginTop: 8 },
  date: { fontSize: 15, color: SUB, marginTop: 4 },
  workout: { ...CARD, borderRadius: 28, padding: 20, marginTop: 18, alignItems: 'center' },
  wTitle: { fontSize: 26, fontWeight: '800', color: INK, marginTop: 14, letterSpacing: -0.5, textAlign: 'center' },
  wSub: { fontSize: 15, color: SUB, marginTop: 4 },
  celebrate: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E7F8EF', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, marginTop: 12 },
  celebrateText: { flexShrink: 1, color: '#0E7A4D', fontSize: 13, fontWeight: '600' },
  startBtn: {
    height: 56, borderRadius: 28, marginTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 5,
  },
  startText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  exTitle: { alignSelf: 'flex-start', fontSize: 18, fontWeight: '700', color: INK, marginTop: 24, marginBottom: 6 },
  exRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', paddingVertical: 12 },
  exDivider: { borderTopWidth: 1, borderTopColor: '#F0F2F7' },
  exIconWrap: { borderRadius: 14, overflow: 'hidden' },
  exName: { fontSize: 16, fontWeight: '600', color: INK },
  exSkill: { fontSize: 12, color: SUB, letterSpacing: 0.8, marginTop: 3 },
  exGo: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  doneTag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#12B76A', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 },
  doneText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 12 },
  sectionTitle: { fontSize: 19, fontWeight: '700', color: INK },
  link: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  weekRow: { flexDirection: 'row', gap: 10 },
  weekCard: { ...CARD, flex: 1, borderRadius: 20, padding: 14, shadowOpacity: 0.05 },
  weekVal: { fontSize: 24, fontWeight: '800', color: INK, marginTop: 6 },
  weekOf: { fontSize: 15, color: SUB, fontWeight: '600' },
  weekLabel: { fontSize: 12, color: SUB, marginTop: 2 },
  tip: { ...CARD, flexDirection: 'row', alignItems: 'center', borderRadius: 20, padding: 16, marginTop: 14, shadowOpacity: 0.05, backgroundColor: '#FFFBEB' },
  tipIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF1C2', alignItems: 'center', justifyContent: 'center' },
  tipTitle: { fontSize: 13, fontWeight: '700', color: '#B45309' },
  tipBody: { fontSize: 14, lineHeight: 20, color: '#344054', marginTop: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { ...CARD, width: '47%', flexGrow: 1, borderRadius: 20, padding: 14, shadowOpacity: 0.05 },
  tileIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tileTitle: { fontSize: 15, fontWeight: '700', color: INK, marginTop: 10 },
  tileDesc: { fontSize: 12, color: SUB, marginTop: 2 },
  backdrop: { flex: 1, backgroundColor: 'rgba(16,21,54,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 34 },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: INK, marginBottom: 12 },
  langRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 56, borderRadius: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: '#EEF0F6', marginTop: 8 },
  langOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  langText: { fontSize: 17, fontWeight: '600', color: INK },
});
