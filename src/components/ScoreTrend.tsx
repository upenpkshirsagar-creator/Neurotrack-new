import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '../i18n';

/** Mini bar chart of recent scores with % change from first to last. */
export default function ScoreTrend({ scores, color = '#5B4CFF', title }: { scores: number[]; color?: string; title?: string }) {
  const { t } = useT();
  if (scores.length < 2) return null;
  const max = Math.max(1, ...scores);
  const first = scores[0];
  const last = scores[scores.length - 1];
  const change = first > 0 ? Math.round(((last - first) / first) * 100) : 100;
  const down = change < 0;
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.title}>{title ?? 'Your progress'}</Text>
        <Text style={[styles.change, { color: down ? '#F04438' : '#12B76A' }]}>
          {down ? '▼' : '▲'} {t('c.overGames', { n: Math.abs(change), g: scores.length })}
        </Text>
      </View>
      <View style={styles.bars}>
        {scores.map((s, i) => {
          const isLast = i === scores.length - 1;
          return (
            <View key={i} style={styles.col}>
              <Text style={[styles.val, { color: isLast ? color : '#667085' }]}>{s}</Text>
              <View style={[styles.bar, { height: Math.max(6, (s / max) * 64), backgroundColor: isLast ? color : `${color}33` }]} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 16, marginTop: 14, borderWidth: 1, borderColor: '#E9ECF5' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 14, fontWeight: '700', color: '#1B1A4A' },
  change: { fontSize: 12, fontWeight: '600' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 86, marginTop: 10 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 6 },
  val: { fontSize: 10, fontWeight: '700', marginBottom: 4 },
});
