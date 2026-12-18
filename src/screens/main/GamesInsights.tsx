import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { FadeIn } from '../../components/ui';
import GameIcon from '../../components/GameIcon';
import { GAMES } from '../../data/games';
import { gameSkillScore, GameStats, PlayLogEntry, weekDays } from '../../data/gameStats';
import { useT } from '../../i18n';

const SKILL_COLOR: Record<string, string> = { memory: '#5B4CFF', focus: '#FF6A4D', speed: '#F5A00B', working: '#15B79E' };
const PLAYABLE = ['pattern', 'colorclash', 'numberorder', 'echo', 'wordsearch', 'oddone', 'sentence', 'pairs'];

/** Brain-game section of Insights: skill bars, weekly activity and per-game history. */
export default function GamesInsights({ stats, log, onOpen }: { stats: GameStats; log: PlayLogEntry[]; onOpen: (id: string) => void }) {
  const { t, list } = useT();
  const week = weekDays();
  const perDay = week.map((d) => log.filter((l) => l.d === d).length);
  const maxDay = Math.max(1, ...perDay);
  const sessions = perDay.reduce((a, b) => a + b, 0);
  const games = GAMES.filter((g) => PLAYABLE.includes(g.id));
  const todayIdx = (new Date().getDay() + 6) % 7;

  return (
    <>
      <FadeIn delay={60}>
        <View style={styles.card}>
          <Text style={styles.h}>{t('ins.skills')}</Text>
          <Text style={styles.sub}>{t('ins.skillsSub')}</Text>
          {games.map((g) => {
            const s = gameSkillScore(g.id, stats[g.id]);
            const c = SKILL_COLOR[g.skill] ?? colors.primary;
            return (
              <View key={g.id} style={styles.skillRow}>
                <Text style={styles.skillName}>{t(`skill.${g.skill}`)}</Text>
                <View style={styles.track}><View style={[styles.fill, { width: `${s ?? 0}%`, backgroundColor: c }]} /></View>
                <Text style={[styles.skillVal, { color: s == null ? '#667085' : c }]}>{s ?? '–'}</Text>
              </View>
            );
          })}
        </View>
      </FadeIn>

      <FadeIn delay={120}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.h}>{t('ins.activity')}</Text>
            <Text style={[styles.badge, { color: colors.primary, backgroundColor: colors.primarySoft }]}>{t('ins.sessions', { n: sessions })}</Text>
          </View>
          <View style={styles.weekBars}>
            {perDay.map((n, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                <Text style={styles.barNum}>{n ? n : ''}</Text>
                <View style={[styles.weekBar, { height: n ? Math.max(8, (n / maxDay) * 70) : 8, backgroundColor: n ? colors.primary : '#E8ECF5' }]} />
                <Text style={[styles.dayL, i === todayIdx && { color: colors.primary, fontWeight: '700' }]}>{list('days.short')[i]}</Text>
              </View>
            ))}
          </View>
        </View>
      </FadeIn>

      <FadeIn delay={180}>
        <View style={styles.card}>
          <Text style={styles.h}>{t('ins.games')}</Text>
          {games.map((g, i) => {
            const s = stats[g.id];
            const recent = s?.recent ?? [];
            const maxR = Math.max(1, ...recent);
            return (
              <Pressable key={g.id} onPress={() => onOpen(g.id)} style={({ pressed }) => [styles.gameRow, i > 0 && styles.divider, pressed && { opacity: 0.7 }]}>
                <GameIcon id={g.id} size={42} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.gName}>{t(`game.${g.id}.title`)}</Text>
                  <Text style={styles.gMeta}>
                    {s ? `${t('games.best', { n: s.best.toLocaleString('en-IN') })}  •  ${t('ins.last', { n: s.last.toLocaleString('en-IN') })}` : t('ins.notPlayed')}
                  </Text>
                </View>
                {recent.length > 0 && (
                  <View style={styles.spark}>
                    {recent.map((v, k) => (
                      <View key={k} style={{ width: 5, borderRadius: 2, height: Math.max(4, (v / maxR) * 24), backgroundColor: k === recent.length - 1 ? colors.primary : '#C9D8FF' }} />
                    ))}
                  </View>
                )}
                <Ionicons name="chevron-forward" size={18} color="#667085" />
              </Pressable>
            );
          })}
        </View>
      </FadeIn>
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 16, borderWidth: 1, borderColor: colors.border },
  h: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.muted, marginTop: 2, marginBottom: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { fontSize: 12, fontWeight: '600', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, overflow: 'hidden' },
  skillRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  skillName: { width: 110, fontSize: 13, color: colors.textSecondary },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#EEF1F7', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  skillVal: { width: 36, textAlign: 'right', fontSize: 14, fontWeight: '700' },
  weekBars: { flexDirection: 'row', alignItems: 'flex-end', height: 116, marginTop: 10, gap: 8 },
  weekBar: { width: '70%', maxWidth: 26, borderRadius: 6 },
  barNum: { fontSize: 11, fontWeight: '700', color: colors.primary, marginBottom: 3 },
  dayL: { fontSize: 11, color: colors.muted, marginTop: 6 },
  gameRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: '#F0F2F7' },
  gName: { fontSize: 15, fontWeight: '600', color: colors.text },
  gMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  spark: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 30, marginRight: 8 },
});
