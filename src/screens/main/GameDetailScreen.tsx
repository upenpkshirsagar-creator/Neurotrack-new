import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Header, Screen } from '../../components/ui';
import GameIcon from '../../components/GameIcon';
import { CATEGORIES, GAMES } from '../../data/games';
import { colors } from '../../theme';
import type { RootProps } from '../../navigation/types';

/** Detail page for games that are not playable yet. */
export default function GameDetailScreen({ navigation, route }: RootProps<'GameDetail'>) {
  const game = GAMES.find((g) => g.id === route.params.id) ?? GAMES[0];
  const cat = CATEGORIES.find((c) => c.key === game.category)?.label ?? '';
  return (
    <Screen edges={['top', 'bottom']} style={{ paddingHorizontal: 16 }} padded={false}>
      <Header title="Brain Game" onBack={() => navigation.goBack()} />
      <View style={styles.hero}><GameIcon id={game.id} size={112} /></View>
      <View style={styles.pill}><Text style={styles.pillText}>{cat}</Text></View>
      <Text style={styles.title}>{game.title}</Text>
      <Text style={styles.desc}>{game.description}</Text>
      <View style={styles.steps}>
        {game.steps.map((s, i) => (
          <View key={s} style={styles.step}>
            <View style={styles.num}><Text style={styles.numText}>{i + 1}</Text></View>
            <Text style={styles.stepText}>{s}</Text>
          </View>
        ))}
      </View>
      <View style={styles.note}>
        <Ionicons name="time-outline" size={18} color={colors.primary} />
        <Text style={styles.noteText}>This game is coming soon. Try Pattern Recall in the meantime.</Text>
      </View>
      <View style={{ flex: 1 }} />
      <Button title="Play Pattern Recall" onPress={() => navigation.replace('PatternIntro')} style={{ marginBottom: 12 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { height: 190, borderRadius: 24, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  pill: { alignSelf: 'flex-start', backgroundColor: '#E8F0FF', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, marginTop: 16 },
  pillText: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '700', color: '#101536', marginTop: 8 },
  desc: { fontSize: 15, lineHeight: 22, color: '#667085', marginTop: 6 },
  steps: { marginTop: 18, gap: 10 },
  step: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#EEF0F6' },
  num: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  stepText: { marginLeft: 12, fontSize: 14, color: '#101536' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#E8F0FF', borderRadius: 12, padding: 12, marginTop: 16 },
  noteText: { flex: 1, fontSize: 13, lineHeight: 19, color: '#344054' },
});
