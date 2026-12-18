import React from 'react';
import BrainMark from './BrainMark';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const GAME_BG: Record<string, string> = {
  pattern: '#2563F5', colorclash: '#FF6A4D', echo: '#15B79E', numberorder: '#F5A00B',
  wordsearch: '#1D6FF2', memorytest: '#7C4DF0', talk: '#9B5CF6',
  oddone: '#E04F8B', sentence: '#2F9E62', pairs: '#0EA5E9',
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
  } else if (id === 'oddone') {
    const c = 13 * s;
    inner = (
      <View style={{ width: c * 2 + 5 * s, flexDirection: 'row', flexWrap: 'wrap', gap: 5 * s }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ width: c, height: c, borderRadius: i === 3 ? c / 2 : 3 * s, backgroundColor: i === 3 ? '#FFD84D' : '#fff' }} />
        ))}
      </View>
    );
  } else if (id === 'sentence') {
    inner = (
      <View style={{ gap: 4 * s }}>
        <View style={{ flexDirection: 'row', gap: 4 * s }}>
          <View style={{ width: 14 * s, height: 9 * s, borderRadius: 3 * s, backgroundColor: '#fff' }} />
          <View style={{ width: 20 * s, height: 9 * s, borderRadius: 3 * s, backgroundColor: '#fff' }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 4 * s }}>
          <View style={{ width: 22 * s, height: 9 * s, borderRadius: 3 * s, backgroundColor: 'rgba(255,255,255,0.6)' }} />
          <View style={{ width: 12 * s, height: 9 * s, borderRadius: 3 * s, backgroundColor: '#FFD84D' }} />
        </View>
      </View>
    );
  } else if (id === 'pairs') {
    const c = 14 * s;
    inner = (
      <View style={{ width: c * 2 + 5 * s, flexDirection: 'row', flexWrap: 'wrap', gap: 5 * s }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ width: c, height: c, borderRadius: 3 * s, backgroundColor: i === 0 || i === 3 ? '#FFD84D' : 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center' }}>
            {i === 1 || i === 2 ? <Text style={{ color: '#0EA5E9', fontSize: 9 * s, fontWeight: '900' }}>?</Text> : null}
          </View>
        ))}
      </View>
    );
  } else if (id === 'memorytest') {
    inner = <BrainMark size={34 * s} />;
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
