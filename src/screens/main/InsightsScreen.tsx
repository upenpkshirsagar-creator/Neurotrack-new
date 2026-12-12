import React, { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Card, Header, ProgressBar, Screen } from '../../components/ui';
import { img } from '../../components/illustrations';
import { colors, radius, type } from '../../theme';
import { rate } from '../../data/api';
import { GAMES } from '../../data/games';
import { GameStats, loadGameStats, loadPlayLog, PlayLogEntry } from '../../data/gameStats';
import { useApp } from '../../state/AppContext';
import { useT } from '../../i18n';
import GamesInsights from './GamesInsights';
import type { TabProps } from '../../navigation/types';

const TABS = ['Overview', 'Week', 'Month', '3 Months'] as const;
const TIPS = [
  'Get 7–8 hours of sleep — memory consolidates while you rest.',
  'A brisk 20-minute walk boosts attention for hours afterwards.',
  'Learn something new each week: a word, a recipe, a song.',
  'Stay social — conversation is great exercise for language skills.',
];

function ratingColor(score: number) {
  if (score >= 85) return colors.success;
  if (score >= 65) return colors.primary;
  if (score >= 45) return colors.warning;
  return colors.danger;
}

function BarChart({ values, labels }: { values: number[]; labels: string[] }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 140, gap: 10, marginTop: 16 }}>
      {values.map((v, i) => {
        const last = i === values.length - 1;
        return (
          <View key={i} style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[type.tiny, { marginBottom: 4, color: last ? colors.primary : colors.muted }]}>{v}</Text>
            <View style={{ width: '100%', maxWidth: 28, height: (v / 100) * 100 + 1, borderRadius: 6, backgroundColor: last ? colors.primary : colors.primarySoft }} />
            <Text style={[type.tiny, { marginTop: 6 }]}>{labels[i]}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function InsightsScreen({ navigation }: TabProps<'Insights'>) {
  const { insights } = useApp();
  const { t } = useT();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  const [stats, setStats] = useState<GameStats>({});
  const [log, setLog] = useState<PlayLogEntry[]>([]);
  const [tipsOpen, setTipsOpen] = useState(false);

  useFocusEffect(useCallback(() => {
    loadGameStats().then(setStats);
    loadPlayLog().then(setLog);
  }, []));

  const hasGames = Object.keys(stats).length > 0;
  const openGame = (id: string) => {
    const g = GAMES.find((x) => x.id === id);
    if (g?.route) navigation.navigate(g.route);
    else navigation.navigate('GameDetail', { id });
  };
  const games = hasGames ? <GamesInsights stats={stats} log={log} onOpen={openGame} /> : null;

  const head = (
    <>
      <Header
        title={t('ins.dashboard')}
        onBack={() => navigation.navigate('Home')}
        right={(
          <Pressable hitSlop={10} onPress={() => navigation.navigate('ComingSoon', { title: 'Notifications' })}>
            <Ionicons name="notifications-outline" size={22} color={colors.text} />
          </Pressable>
        )}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={type.h1}>{t('ins.title')}</Text>
          <Text style={[type.body, { marginTop: 4 }]}>{t('ins.sub')}</Text>
        </View>
        <Image source={img.homeAvatar} style={{ width: 64, height: 64, borderRadius: 32 }} />
      </View>
    </>
  );

  if (!insights) {
    return (
      <Screen scroll edges={['top']}>
        {head}
        {!hasGames ? (
          <Card style={{ marginTop: 24, alignItems: 'center', paddingVertical: 32 }}>
            <Ionicons name="lock-closed-outline" size={36} color={colors.muted} />
            <Text style={[type.h3, { marginTop: 12 }]}>{t('ins.noGames')}</Text>
            <Text style={[type.body, { textAlign: 'center', marginTop: 6 }]}>{t('ins.noGamesSub')}</Text>
            <Button title={t('ins.playGame')} arrow onPress={() => navigation.navigate('Test')} style={{ marginTop: 20, alignSelf: 'stretch' }} />
            <Button title={t('ins.takeTest')} variant="outline" onPress={() => navigation.navigate('MemoryTest')} style={{ marginTop: 10, alignSelf: 'stretch' }} />
          </Card>
        ) : (
          <>
            {games}
            <Card style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="lock-closed-outline" size={24} color={colors.memory} />
              <Text style={[type.body, { flex: 1, marginHorizontal: 12, color: colors.text }]}>{t('ins.noTest')}</Text>
              <Pressable onPress={() => navigation.navigate('MemoryTest')} hitSlop={8}>
                <Ionicons name="arrow-forward-circle" size={30} color={colors.primary} />
              </Pressable>
            </Card>
          </>
        )}
      </Screen>
    );
  }

  const chart = tab === 'Month'
    ? { values: insights.history.month, labels: ['W1', 'W2', 'W3', 'W4'] }
    : tab === '3 Months'
      ? { values: insights.history.quarter, labels: ['M1', 'M2', 'M3'] }
      : { values: insights.history.week, labels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'] };
  const r = rate(insights.overall);

  return (
    <Screen scroll edges={['top']}>
      {head}
      <View style={styles.tabs}>
        {TABS.map((k) => {
          const on = k === tab;
          return (
            <Pressable key={k} onPress={() => setTab(k)} style={[styles.tab, on && styles.tabActive]}>
              <Text style={{ fontSize: 12, color: on ? '#fff' : colors.textSecondary, fontWeight: '500' }}>{k}</Text>
            </Pressable>
          );
        })}
      </View>

      <Card style={{ marginTop: 16 }}>
        <Text style={type.h3}>Overall Cognitive Score</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 8 }}>
          <Text>
            <Text style={{ fontSize: 40, fontWeight: '700', color: colors.text }}>{insights.overall}</Text>
            <Text style={{ fontSize: 18, color: colors.muted }}> / 100</Text>
          </Text>
          <Text style={{ color: ratingColor(insights.overall), fontWeight: '600', marginBottom: 10 }}>{r}</Text>
        </View>
        <Text style={type.small}>Better than {insights.betterThan}% of users</Text>
      </Card>

      <Card style={{ marginTop: 16 }}>
        <Text style={type.h3}>Score Trend · {tab === 'Overview' ? 'Week' : tab}</Text>
        <BarChart values={chart.values} labels={chart.labels} />
      </Card>

      <Card style={{ marginTop: 16 }}>
        <Text style={type.h3}>Domain Performance</Text>
        {insights.domains.map((d) => (
          <View key={d.key} style={styles.domain}>
            <View style={[styles.domainIcon, { backgroundColor: d.tintSoft }]}>
              <Ionicons name={d.icon as keyof typeof Ionicons.glyphMap} size={18} color={d.color} />
            </View>
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={{ fontSize: 13, color: colors.text, marginBottom: 6 }}>{d.label}</Text>
              <ProgressBar value={d.score / 100} color={d.color} height={5} />
            </View>
            <View style={{ alignItems: 'flex-end', width: 56 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>{d.score}<Text style={type.tiny}>/ 100</Text></Text>
              <Text style={{ fontSize: 11, color: ratingColor(d.score) }}>{rate(d.score)}</Text>
            </View>
          </View>
        ))}
      </Card>

      {tab === 'Overview' && games}

      <View style={styles.keepUp}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="trending-up" size={22} color={colors.success} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: colors.text, fontWeight: '600' }}>Keep it up !</Text>
            <Text style={[type.small, { marginTop: 2 }]}>Your brain is doing great. Stay consistent.</Text>
          </View>
          <Pressable style={styles.tipsBtn} onPress={() => setTipsOpen((v) => !v)}>
            <Text style={{ color: colors.success, fontWeight: '600', fontSize: 13 }}>{tipsOpen ? 'Hide Tips' : 'View Tips'}</Text>
          </Pressable>
        </View>
        {tipsOpen && (
          <View style={{ marginTop: 12, gap: 8 }}>
            {TIPS.map((tip) => (
              <View key={tip} style={{ flexDirection: 'row' }}>
                <Ionicons name="bulb-outline" size={14} color={colors.success} style={{ marginTop: 2 }} />
                <Text style={[type.small, { marginLeft: 8, flex: 1, color: colors.textSecondary }]}>{tip}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, marginTop: 16 },
  tab: { flex: 1, height: 32, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  domain: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  domainIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  keepUp: { backgroundColor: colors.successSoft, borderRadius: radius.lg, padding: 16, marginTop: 16 },
  tipsBtn: { borderWidth: 1.5, borderColor: colors.success, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: '#fff' },
});
