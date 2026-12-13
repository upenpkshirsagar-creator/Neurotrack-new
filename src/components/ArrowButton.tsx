import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

/** Round card arrow used on game rows. Fills with the primary CTA blue while pressed or opening. */
export default function ArrowButton({ active, size = 36 }: { active?: boolean; size?: number }) {
  return (
    <View style={[styles.btn, { width: size, height: size, borderRadius: size / 2 }, active && styles.on]}>
      <Ionicons name="chevron-forward" size={size * 0.5} color={active ? '#fff' : colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#1F3A8A', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  on: { backgroundColor: colors.primary, transform: [{ scale: 0.92 }] },
});
