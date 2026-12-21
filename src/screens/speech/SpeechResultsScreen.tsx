import React from 'react';
import { Image, Text, View } from 'react-native';
import { Button, Card, Header, ProgressBar, Screen } from '../../components/ui';
import { img } from '../../components/illustrations';
import { Ionicons } from '@expo/vector-icons';
import { SPEECH_METRICS, SPEECH_QUESTIONS } from '../../data/mockData';
import { useT } from '../../i18n';
import { useApp } from '../../state/AppContext';
import { colors, type } from '../../theme';
import type { RootProps } from '../../navigation/types';

export default function SpeechResultsScreen({ navigation, route }: RootProps<'SpeechResults'>) {
  const { speechResults } = useApp();
  const { t } = useT();
  const r = speechResults.find((x) => x.id === route.params?.resultId) ?? speechResults[speechResults.length - 1];
  const toMain = (screen: 'Insights' | 'Test') => navigation.reset({ index: 0, routes: [{ name: 'Main', params: { screen } }] });
  const score = r?.score ?? 0;
  const secs = r ? Math.round(r.answers.reduce((s, a) => s + a.durationMs, 0) / 1000) : 0;

  return (
    <Screen bg="#fff" scroll>
      <Header title="Speech Test" />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={type.h2}>Great job!</Text>
          <Text style={[type.body, { marginTop: 4 }]}>You&apos;ve completed the speech test</Text>
        </View>
        <Image source={img.brainCheer} style={{ width: 100, height: 70 }} resizeMode="contain" />
      </View>

      <Card style={{ marginTop: 12 }}>
        <Text style={{ fontSize: 13, color: colors.muted }}>Language Score</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Text>
            <Text style={{ fontSize: 36, fontWeight: '700', color: colors.text }}>{score}</Text>
            <Text style={{ fontSize: 18, color: colors.muted }}> / 100</Text>
          </Text>
          <Text style={{ color: score >= 80 ? colors.success : colors.purple, fontWeight: '600', marginBottom: 8 }}>{score >= 80 ? 'Excellent' : 'Good'}</Text>
        </View>
        <Text style={type.small}>
          {r?.answers.length ?? 0} answers · {secs}s of speech analysed{r?.ai ? ` · ${t('sp.wpm', { n: r.ai.wpm })}` : ''}
        </Text>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text style={type.h3}>Breakdown</Text>
        {SPEECH_METRICS.map((m) => {
          const v = r?.metrics[m] ?? 0;
          return (
            <View key={m} style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ fontSize: 13, color: colors.textSecondary }}>{m}</Text>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>{v}</Text>
              </View>
              <ProgressBar value={v / 100} color={colors.purple} track="#EEEAF8" height={5} />
            </View>
          );
        })}
      </Card>

      {r?.ai && (
        <>
          <Card style={{ marginTop: 12 }}>
            <Text style={type.h3}>{t('sp.feedback')}</Text>
            <Text style={[type.body, { marginTop: 8, color: colors.text }]}>{r.ai.feedback.summary}</Text>
            <FeedbackList title={t('sp.strengths')} items={r.ai.feedback.strengths} icon="checkmark-circle-outline" color={colors.success} />
            <FeedbackList title={t('sp.suggestions')} items={r.ai.feedback.suggestions} icon="bulb-outline" color={colors.purple} />
          </Card>
          <Card style={{ marginTop: 12 }}>
            <Text style={type.h3}>{t('sp.said')}</Text>
            {r.ai.answers.map((a, i) => (
              <View key={a.questionId} style={{ marginTop: 14, paddingTop: i ? 14 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary }}>
                  {(SPEECH_QUESTIONS.find((q) => q.id === a.questionId)?.prompt ?? '').replace(/\s+/g, ' ')}
                </Text>
                <Text style={[type.body, { marginTop: 4, fontStyle: 'italic' }]}>“{a.transcript || '…'}”</Text>
                {!!a.note && <Text style={[type.small, { marginTop: 4, color: colors.purple }]}>{a.note}</Text>}
              </View>
            ))}
          </Card>
        </>
      )}
      <Text style={[type.tiny, { marginTop: 14, textAlign: 'center' }]}>
        {r?.source === 'ai' ? t('sp.aiNote') : r?.aiError ? t('sp.aiFailed') : t('sp.simulated')}
      </Text>

      <Button title="View Insights" variant="purple" arrow onPress={() => toMain('Insights')} style={{ marginTop: 16 }} />
      <Button title="Back to Tests" variant="outline" onPress={() => toMain('Test')} style={{ marginTop: 10, marginBottom: 16 }} />
    </Screen>
  );
}

function FeedbackList({ title, items, icon, color }: { title: string; items: string[]; icon: keyof typeof Ionicons.glyphMap; color: string }) {
  if (!items.length) return null;
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>{title}</Text>
      {items.map((it) => (
        <View key={it} style={{ flexDirection: 'row', marginTop: 6 }}>
          <Ionicons name={icon} size={16} color={color} style={{ marginTop: 2 }} />
          <Text style={[type.small, { flex: 1, marginLeft: 8, color: colors.textSecondary }]}>{it}</Text>
        </View>
      ))}
    </View>
  );
}
