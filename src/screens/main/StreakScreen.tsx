import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import BrainMark from '../../components/BrainMark';
import { Button, FadeIn, Header } from '../../components/ui';
import { dayKey, dayStreak, loadPlayDays, loadPlayLog, longestStreak, PlayLogEntry, weekDays } from '../../data/gameStats';
import { useApp } from '../../state/AppContext';
import { useT } from '../../i18n';
import { colors, radius, shadow } from '../../theme';
import type { RootProps } from '../../navigation/types';

const MILESTONES = [3, 7, 14, 30, 60, 100];
const BAND = '#DCE7FF';
const INK = '#101828';

function MilestoneBar({ value }: { value: number }) {
  const w = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(w, { toValue: value, duration: 900, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [value, w]);
  return (
    <View style={styles.msTrack}>
      <Animated.View style={[styles.msFill, { width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}>
        <LinearGradient colors={['#5B9BFF', colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

export default function StreakScreen({ navigation }: RootProps<'Streak'>) {
  const { t, list } = useT();
  const { memoryResults, speechResults } = useApp();
  const [days, setDays] = useState<string[]>([]);
  const [log, setLog] = useState<PlayLogEntry[]>([]);
  const [offset, setOffset] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;

  useFocusEffect(useCallback(() => {
    Promise.all([loadPlayDays(), loadPlayLog()]).then(([d, l]) => { setDays(d); setLog(l); });
  }, []));

  const now = new Date();
  const today = dayKey(now);
  const testDays = [...memoryResults, ...speechResults].map((r) => dayKey(new Date(r.date)));
  const all = new Set([...days, ...testDays]);
  const allList = [...all];
  const current = dayStreak(allList, now);
  const longest = Math.max(longestStreak(allList), current);
  const playedToday = all.has(today);
  const nextMs = MILESTONES.find((m) => m > current);
  const prevMs = [...MILESTONES].reverse().find((m) => m <= current) ?? 0;
  const msProgress = nextMs ? (current - prevMs) / (nextMs - prevMs) : 1;
  const week = weekDays(now);
  const sessionsWeek = log.filter((l) => week.includes(l.d)).length + testDays.filter((d) => week.includes(d)).length;
  const sessionsAll = log.length + testDays.length;

  // Month grid, Monday first.
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const lead = (month.getDay() + 6) % 7;
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: daysIn }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const activeInMonth = cells.filter((d) => d && all.has(dayKey(d))).length;

  const shiftMonth = (dir: number) => {
    Animated.timing(fade, { toValue: 0, duration: 120, useNativeDriver: false }).start(() => {
      setOffset((o) => o + dir);
      Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: false }).start();
    });
  };

  const daysLabel = (n: number) => t(n === 1 ? 'st.day' : 'st.days', { n });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <View style={{ paddingHorizontal: 16 }}>
        <Header title={t('st.title')} onBack={() => navigation.goBack()} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <LinearGradient colors={['#5B9BFF', colors.primary, '#1747D1']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.hero}>
            <View style={styles.heroGlow} />
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroLabel}>{t('st.current')}</Text>
                <View style={styles.heroRow}>
                  <Ionicons name="flame" size={30} color="#FFB443" />
                  <Text style={styles.heroNum}>{current}</Text>
                </View>
                <Text style={styles.heroUnit}>{daysLabel(current)}</Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={{ flex: 1, paddingLeft: 18 }}>
                <Text style={styles.heroLabel}>{t('st.longest')}</Text>
                <View style={styles.heroRow}>
                  <Ionicons name="trophy" size={26} color="#FFD34D" />
                  <Text style={styles.heroNum}>{longest}</Text>
                </View>
                <Text style={styles.heroUnit}>{daysLabel(longest)}</Text>
              </View>
            </View>
            <View style={styles.heroNote}>
              <Ionicons name={playedToday ? 'shield-checkmark' : 'alarm-outline'} size={15} color="#fff" />
              <Text style={styles.heroNoteText}>{playedToday ? t('st.safe') : t('st.keep')}</Text>
            </View>
          </LinearGradient>
        </FadeIn>

        <FadeIn delay={80}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('st.milestones')}</Text>
            <View style={styles.msRow}>
              <View style={{ flex: 1 }}>
                <MilestoneBar value={msProgress} />
                <Text style={styles.msText}>
                  {nextMs ? t('st.toNext', { n: nextMs - current, m: nextMs }) : t('st.allDone')}
                </Text>
              </View>
              <View style={styles.msTrophy}>
                <Ionicons name="trophy" size={22} color={nextMs ? '#98A2B3' : '#FFB400'} />
                {nextMs && <Text style={styles.msTrophyText}>{nextMs}</Text>}
              </View>
            </View>
            <View style={styles.badges}>
              {MILESTONES.map((m) => {
                const got = longest >= m;
                return (
                  <View key={m} style={styles.badge}>
                    <View style={[styles.shield, got ? styles.shieldOn : null]}>
                      <MaterialCommunityIcons name={got ? 'shield-star' : 'shield-outline'} size={22} color={got ? '#fff' : '#B4BCCB'} />
                    </View>
                    <Text style={[styles.badgeText, got && { color: colors.primary }]}>{m}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </FadeIn>

        <FadeIn delay={160}>
          <View style={styles.card}>
            <View style={styles.monthHead}>
              <Pressable onPress={() => shiftMonth(-1)} hitSlop={10} style={styles.navBtn} accessibilityLabel="Previous month">
                <Ionicons name="chevron-back" size={18} color={INK} />
              </Pressable>
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.monthTitle}>{list('months')[month.getMonth()]} {month.getFullYear()}</Text>
                <Text style={styles.monthSub}>{t('st.played', { n: activeInMonth })}</Text>
              </View>
              <Pressable onPress={() => shiftMonth(1)} hitSlop={10} disabled={offset >= 0} style={[styles.navBtn, offset >= 0 && { opacity: 0.3 }]} accessibilityLabel="Next month">
                <Ionicons name="chevron-forward" size={18} color={INK} />
              </Pressable>
            </View>
            <View style={styles.weekRow}>
              {list('days.short').map((d, i) => <Text key={i} style={styles.weekTxt}>{d}</Text>)}
            </View>
            <Animated.View style={[styles.grid, { opacity: fade }]}>
              {cells.map((d, i) => {
                if (!d) return <View key={i} style={styles.cell} />;
                const k = dayKey(d);
                const on = all.has(k);
                const col = i % 7;
                const prev = new Date(d); prev.setDate(d.getDate() - 1);
                const next = new Date(d); next.setDate(d.getDate() + 1);
                const joinL = on && col > 0 && all.has(dayKey(prev)) && d.getDate() > 1;
                const joinR = on && col < 6 && all.has(dayKey(next)) && d.getDate() < daysIn;
                const isToday = k === today;
                const future = d > now && !isToday;
                return (
                  <View key={i} style={styles.cell}>
                    {joinL && <View style={[styles.band, { left: 0, right: '50%' }]} />}
                    {joinR && <View style={[styles.band, { left: '50%', right: 0 }]} />}
                    <View style={[styles.day, on && styles.dayOn, isToday && !on && styles.dayToday]}>
                      {on ? (
                        <Ionicons name="flame" size={16} color="#fff" />
                      ) : (
                        <Text style={[styles.dayTxt, future && { color: '#C9CEDC' }, isToday && { color: colors.primary, fontWeight: '800' }]}>{d.getDate()}</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </Animated.View>
            {all.size === 0 && <Text style={styles.empty}>{t('st.empty')}</Text>}
          </View>
        </FadeIn>

        <FadeIn delay={240}>
          <View style={styles.statRow}>
            <View style={[styles.card, styles.stat]}>
              <View style={[styles.statIcon, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="calendar" size={18} color={colors.primary} />
              </View>
              <Text style={styles.statNum}>{sessionsWeek}</Text>
              <Text style={styles.statLabel}>{t('st.sessions')} · {t('st.thisWeek')}</Text>
            </View>
            <View style={[styles.card, styles.stat]}>
              <View style={[styles.statIcon, { backgroundColor: '#FFF1E6' }]}>
                <BrainMark size={19} color="#FF7A1A" />
              </View>
              <Text style={styles.statNum}>{sessionsAll}</Text>
              <Text style={styles.statLabel}>{t('st.sessions')} · {t('st.total')}</Text>
            </View>
          </View>
        </FadeIn>

        <Button title={t('st.more')} arrow onPress={() => navigation.navigate('Main', { screen: 'Insights' })} style={{ marginTop: 18 }} />
        {!playedToday && (
          <Button title={t('st.play')} variant="outline" onPress={() => navigation.navigate('Main', { screen: 'Test' })} style={{ marginTop: 10 }} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  hero: { borderRadius: 24, padding: 20, overflow: 'hidden' },
  heroGlow: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.1)', top: -80, right: -60 },
  heroLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600' },
  heroRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  heroNum: { color: '#fff', fontSize: 40, fontWeight: '800', marginLeft: 8, letterSpacing: -1 },
  heroUnit: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  heroDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.25)' },
  heroNote: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, marginTop: 18 },
  heroNoteText: { color: '#fff', fontSize: 13, fontWeight: '600', marginLeft: 8 },
  card: { backgroundColor: '#fff', borderRadius: radius.lg, padding: 16, marginTop: 14, borderWidth: 1, borderColor: colors.border, ...shadow },
  cardTitle: { fontSize: 16, fontWeight: '700', color: INK },
  msRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  msTrack: { height: 10, borderRadius: 5, backgroundColor: '#EEF2FA', overflow: 'hidden' },
  msFill: { height: 10, borderRadius: 5, overflow: 'hidden' },
  msText: { fontSize: 13, color: colors.textSecondary, marginTop: 8 },
  msTrophy: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#F4F6FB', alignItems: 'center', justifyContent: 'center', marginLeft: 14 },
  msTrophyText: { position: 'absolute', bottom: 3, fontSize: 9, fontWeight: '800', color: '#667085' },
  badges: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  badge: { alignItems: 'center' },
  shield: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#F4F6FB', alignItems: 'center', justifyContent: 'center' },
  shieldOn: { backgroundColor: colors.primary },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#667085', marginTop: 4 },
  monthHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F4F6FB', alignItems: 'center', justifyContent: 'center' },
  monthTitle: { fontSize: 16, fontWeight: '700', color: INK },
  monthSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  weekRow: { flexDirection: 'row', marginTop: 14 },
  weekTxt: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 12, fontWeight: '600', color: '#667085' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  band: { position: 'absolute', top: 7, height: 30, backgroundColor: BAND },
  day: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.primary },
  dayToday: { borderWidth: 1.5, borderColor: colors.primary },
  dayTxt: { fontSize: 13, color: INK, fontWeight: '500' },
  empty: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 10 },
  statRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1 },
  statIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statNum: { fontSize: 24, fontWeight: '800', color: INK, marginTop: 10 },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
