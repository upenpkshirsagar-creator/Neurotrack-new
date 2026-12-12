import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import BrainMark from '../../components/BrainMark';
import { colors } from '../../theme';
import { FadeIn } from '../../components/ui';
import GameIcon from '../../components/GameIcon';
import { CATEGORIES, CategoryKey, Game, GAMES } from '../../data/games';
import { dayKey, dayStreak, GameStat, GameStats, loadGameStats, loadPlayDays } from '../../data/gameStats';
import { useApp } from '../../state/AppContext';
import { useT } from '../../i18n';
import type { TabProps } from '../../navigation/types';

const INK = '#101536';
const ICON_H = 36;
const UNDERLINE_W = 52;

function CatIcon({ k, color }: { k: CategoryKey; color: string }) {
  switch (k) {
    case 'all': return <Ionicons name="copy-outline" size={24} color={color} />;
    case 'memory': return <BrainMark size={26} color={color} />;
    case 'speech': return <Ionicons name="mic-outline" size={24} color={color} />;
    case 'focus': return <Ionicons name="radio-button-on-outline" size={24} color={color} />;
    case 'language': return <Ionicons name="chatbubble-ellipses-outline" size={24} color={color} />;
    default: return null;
  }
}

type PartialStat = Pick<GameStat, 'plays' | 'best' | 'last' | 'recent' | 'lastPlayed'>;

function fromResults(rs: { score: number; date: string }[]): PartialStat | undefined {
  if (!rs.length) return undefined;
  return {
    plays: rs.length,
    best: Math.max(...rs.map((r) => r.score)),
    last: rs[rs.length - 1].score,
    recent: rs.slice(-8).map((r) => r.score),
    lastPlayed: new Date(rs[rs.length - 1].date).getTime(),
  };
}

export default function GamesScreen({ navigation }: TabProps<'Test'>) {
  const { t, list } = useT();
  const { memoryResults, speechResults } = useApp();
  const [cat, setCat] = useState<CategoryKey>('all');
  const [collapsed, setCollapsed] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [stats, setStats] = useState<GameStats>({});
  const [days, setDays] = useState<string[]>([]);

  const collapse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(collapse, { toValue: collapsed ? 1 : 0, duration: 420, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
  }, [collapsed, collapse]);

  // Underline that slides under the selected category.
  const layouts = useRef<Record<string, { x: number; w: number }>>({});
  const ulX = useRef(new Animated.Value(0)).current;
  const ulW = useRef(new Animated.Value(0)).current;
  const moveTo = useCallback((k: string, animate = true) => {
    const l = layouts.current[k];
    if (!l) return;
    const x = l.x + (l.w - UNDERLINE_W) / 2;
    if (!animate) {
      ulX.setValue(x);
      ulW.setValue(UNDERLINE_W);
      return;
    }
    Animated.parallel([
      Animated.spring(ulX, { toValue: x, useNativeDriver: false, speed: 18, bounciness: 6 }),
      Animated.spring(ulW, { toValue: UNDERLINE_W, useNativeDriver: false, speed: 18, bounciness: 6 }),
    ]).start();
  }, [ulX, ulW]);

  const listFade = useRef(new Animated.Value(1)).current;
  const pick = (k: CategoryKey) => {
    if (k === cat) return;
    setCat(k);
    moveTo(k);
    listFade.setValue(0.2);
    Animated.timing(listFade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  };

  useFocusEffect(useCallback(() => {
    setOpening(null);
    loadGameStats().then(setStats);
    loadPlayDays().then(setDays);
  }, []));

  const statFor = (id: string): PartialStat | undefined => {
    if (id === 'memorytest') return fromResults(memoryResults);
    if (id === 'talk') return fromResults(speechResults);
    return stats[id];
  };

  const allDays = new Set([...days, ...[...memoryResults, ...speechResults].map((r) => dayKey(new Date(r.date)))]);
  const streak = dayStreak([...allDays]);
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const week = list('days.short').map((l, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return { l, on: allDays.has(dayKey(d)), today: i === (now.getDay() + 6) % 7 };
  });
  const totalPlays = GAMES.reduce((s, g) => s + (statFor(g.id)?.plays ?? 0), 0);
  const tried = GAMES.filter((g) => statFor(g.id)).length;

  const open = (g: Game) => {
    setOpening(g.id);
    setTimeout(() => (g.route ? navigation.navigate(g.route) : navigation.navigate('GameDetail', { id: g.id })), 160);
  };

  const shown = cat === 'all' ? GAMES : GAMES.filter((g) => g.category === cat);

  const onScroll = (e: { nativeEvent: { contentOffset: { y: number } } }) => {
    const y = e.nativeEvent.contentOffset.y;
    if (y > 24 && !collapsed) setCollapsed(true);
    else if (y <= 24 && collapsed) setCollapsed(false);
  };

  const iconH = collapse.interpolate({ inputRange: [0, 1], outputRange: [ICON_H, 0] });
  const iconOpacity = collapse.interpolate({ inputRange: [0, 0.5], outputRange: [1, 0], extrapolate: 'clamp' });
  const iconScale = collapse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.6] });
  const labelGap = collapse.interpolate({ inputRange: [0, 1], outputRange: [2, 0] });
  const ulOpacity = collapse.interpolate({ inputRange: [0, 0.4], outputRange: [1, 0], extrapolate: 'clamp' });
  const pillOpacity = collapse.interpolate({ inputRange: [0.3, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const pillOnBg = collapse.interpolate({ inputRange: [0.3, 1], outputRange: ['rgba(31,107,255,0)', colors.primary], extrapolate: 'clamp' });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F1EFFF' }} edges={['top']}>
      <LinearGradient colors={['#F7F7FC', '#EEEBFF', '#E9E6FF']} style={StyleSheet.absoluteFill} />
      <View style={styles.wrap}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.navigate('Home')} hitSlop={12} accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={24} color={INK} />
          </Pressable>
          <Text style={styles.title}>{t('games.title')}</Text>
        </View>

        <View style={styles.cats}>
          {CATEGORIES.map((c) => {
            const on = c.key === cat;
            return (
              <Pressable
                key={c.key}
                onPress={() => pick(c.key)}
                onLayout={(e) => {
                  layouts.current[c.key] = { x: e.nativeEvent.layout.x, w: e.nativeEvent.layout.width };
                  if (c.key === cat) moveTo(c.key, false);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={({ pressed }) => [styles.cat, pressed && { transform: [{ scale: 0.95 }] }]}
              >
                {({ pressed }) => (
                  <>
                    <Animated.View pointerEvents="none" style={[styles.pillBg, { opacity: pillOpacity }]} />
                    {(on || pressed) && (
                      <Animated.View
                        pointerEvents="none"
                        style={[styles.pillBg, on ? { backgroundColor: pillOnBg, borderWidth: 0 } : { backgroundColor: 'rgba(0,0,0,0.04)', borderWidth: 0 }]}
                      />
                    )}
                    <Animated.View style={{ height: iconH, opacity: iconOpacity, transform: [{ scale: iconScale }], alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      <CatIcon k={c.key} color={on ? colors.primary : '#5A6178'} />
                    </Animated.View>
                    <Animated.Text style={[styles.catText, { marginTop: labelGap }, on && { color: collapsed ? '#fff' : colors.primary, fontWeight: '600' }]}>
                      {t(`cat.${c.key}`)}
                    </Animated.Text>
                  </>
                )}
              </Pressable>
            );
          })}
          <Animated.View pointerEvents="none" style={[styles.underline, { left: ulX, width: ulW, opacity: ulOpacity }]} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: 14, paddingBottom: 32, gap: 12 }}
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={{ opacity: listFade, gap: 12 }}>
            {cat === 'all' && (
              <View style={styles.summary}>
                <View style={styles.sumRow}>
                  <View style={styles.flame}><Ionicons name="flame" size={20} color="#FF7A1A" /></View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.sumTitle}>{streak > 0 ? t('games.streak', { n: streak }) : t('games.startStreak')}</Text>
                    <Text style={styles.sumSub}>
                      {totalPlays > 0 ? t('games.summary', { n: totalPlays, a: tried, b: GAMES.length }) : t('games.playToday')}
                    </Text>
                  </View>
                </View>
                <View style={styles.weekRow}>
                  {week.map((d, i) => (
                    <View key={i} style={{ alignItems: 'center', gap: 4 }}>
                      <View style={[styles.dot, d.on && styles.dotOn, !d.on && d.today && styles.dotToday]}>
                        {d.on && <Ionicons name="checkmark" size={13} color="#fff" />}
                      </View>
                      <Text style={[styles.dotLabel, d.today && { color: colors.primary, fontWeight: '700' }]}>{d.l}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {shown.map((g, i) => {
              const s = statFor(g.id);
              const active = opening === g.id;
              const r = s?.recent ?? [];
              const trend = r.length >= 2 ? r[r.length - 1] - r[r.length - 2] : 0;
              return (
                <FadeIn key={`${cat}-${g.id}`} delay={i * 45} from={10}>
                  <View style={[styles.card, active && styles.cardActive]}>
                    <GameIcon id={g.id} size={64} />
                    <View style={{ flex: 1, marginLeft: 14, marginRight: 8 }}>
                      <Text style={styles.cardTitle}>{t(`game.${g.id}.title`)}</Text>
                      <Text style={styles.cardDesc} numberOfLines={2}>{t(`game.${g.id}.desc`)}</Text>
                      {!s ? (
                        <View style={styles.newTag}><Text style={[styles.newText, { color: colors.primary }]}>{t('games.new')}</Text></View>
                      ) : (
                        <View style={styles.metaRow}>
                          <Ionicons name="trophy" size={12} color="#F5A400" />
                          <Text style={styles.meta}>
                            {' '}{t('games.best', { n: s.best.toLocaleString('en-IN') })}{'  •  '}{t('games.playedN', { n: s.plays })}
                          </Text>
                          {trend !== 0 && (
                            <Ionicons name={trend > 0 ? 'trending-up' : 'trending-down'} size={14} color={trend > 0 ? '#12B76A' : '#F04438'} style={{ marginLeft: 6 }} />
                          )}
                        </View>
                      )}
                    </View>
                    <Pressable
                      onPress={() => open(g)}
                      unstable_pressDelay={90}
                      hitSlop={12}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${t(`game.${g.id}.title`)}`}
                    >
                      {({ pressed }) => (
                        <View style={[styles.cta, (pressed || active) && { backgroundColor: '#7B61FF', transform: [{ scale: 0.92 }] }]}>
                          <Ionicons name="chevron-forward" size={18} color={pressed || active ? '#fff' : '#7B61FF'} />
                        </View>
                      )}
                    </Pressable>
                  </View>
                </FadeIn>
              );
            })}
          </Animated.View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const cardShadow = { shadowColor: '#3B2E8F', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 };

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 16, maxWidth: 520, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52 },
  title: { fontSize: 19, fontWeight: '600', color: INK },
  cats: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(16,21,54,0.06)' },
  cat: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  catText: { fontSize: 13, color: '#30364F' },
  pillBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E4E7F0' },
  underline: { position: 'absolute', bottom: -1, height: 3, borderRadius: 2, backgroundColor: colors.primary },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 12, ...cardShadow },
  cardActive: { backgroundColor: '#F5F8FF' },
  cardTitle: { fontSize: 17, fontWeight: '600', color: INK },
  cardDesc: { fontSize: 13, lineHeight: 18, color: '#667085', marginTop: 4 },
  cta: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#3B2E8F', shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  meta: { fontSize: 12, color: '#475467', fontWeight: '500' },
  newTag: { alignSelf: 'flex-start', backgroundColor: '#E8F0FF', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, marginTop: 6 },
  newText: { fontSize: 11, fontWeight: '700' },
  summary: { backgroundColor: '#fff', borderRadius: 16, padding: 14, ...cardShadow },
  sumRow: { flexDirection: 'row', alignItems: 'center' },
  flame: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#FFF1E6', alignItems: 'center', justifyContent: 'center' },
  sumTitle: { fontSize: 16, fontWeight: '700', color: INK },
  sumSub: { fontSize: 12, color: '#667085', marginTop: 2 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingHorizontal: 4 },
  dot: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#F0F2F8', alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: '#FF8A2A' },
  dotToday: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#fff' },
  dotLabel: { fontSize: 11, color: '#667085' },
});
