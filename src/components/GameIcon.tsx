import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

export const GAME_BG: Record<string, string> = {
  pattern: '#2563F5', colorclash: '#FF6A4D', echo: '#15B79E', numberorder: '#F5A00B',
  wordsearch: '#1D6FF2', memorytest: '#7C4DF0', talk: '#9B5CF6',
};

/** Flat, drawn icon for each game (scales with `size`). */
export default function GameIcon({ id, size = 64 }: { id: string; size?: number }) {
  const s = size / 64;
  let inner: React.ReactNode = null;
  if (id === 'pattern') {
    const cell = 12 * s;
    inner = (
      <View style={{ width: cell * 3 + 6 * s, flexDirection: 'row', flexWrap: 'wrap', gap: 3 * s }}>
        {Array.from({ length: 9 }).map((_, i) => (
          <View key={i} style={{ width: cell, height: cell, borderRadius: 3 * s, backgroundColor: i === 4 ? '#fff' : 'rgba(255,255,255,0.85)' }} />
        ))}
      </View>
    );
  } else if (id === 'colorclash') {
    inner = <Text style={{ color: '#fff', fontSize: 26 * s, fontWeight: '800' }}>Aa</Text>;
  } else if (id === 'echo') {
    inner = (
      <View style={{ width: 36 * s, height: 34 * s }}>
        <View style={{ position: 'absolute', left: 0, top: 6 * s, width: 22 * s, height: 28 * s, borderRadius: 5 * s, backgroundColor: 'rgba(255,255,255,0.5)' }} />
        <View style={{ position: 'absolute', right: 0, top: 0, width: 22 * s, height: 28 * s, borderRadius: 5 * s, backgroundColor: '#fff' }} />
      </View>
    );
  } else if (id === 'numberorder') {
    inner = <Text style={{ color: '#fff', fontSize: 26 * s, fontWeight: '800' }}>24</Text>;
  } else if (id === 'wordsearch') {
    inner = (
      <View style={{ transform: [{ rotate: '-35deg' }], borderWidth: 2 * s, borderColor: '#fff', borderRadius: 6 * s, paddingHorizontal: 4 * s, paddingVertical: 2 * s }}>
        <Text style={{ color: '#fff', fontSize: 9 * s, fontWeight: '800', letterSpacing: 1 }}>WORD</Text>
      </View>
    );
  } else if (id === 'memorytest') {
    inner = <MaterialCommunityIcons name="brain" size={32 * s} color="#fff" />;
  } else if (id === 'talk') {
    inner = <Ionicons name="mic" size={30 * s} color="#fff" />;
  }
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: 14 * s, backgroundColor: GAME_BG[id] ?? '#2563F5' }]}>
      {inner}
    </View>
  );
}

const styles = StyleSheet.create({ box: { alignItems: 'center', justifyContent: 'center' } });
