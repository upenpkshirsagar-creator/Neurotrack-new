import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme';

/** The blue gradient brain circle used on the Home dashboard. */
export default function BrainBadge({ size, trophy, style }: { size: number; trophy?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient
      colors={['#5B9BFF', colors.primary, '#1747D1']}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      {trophy
        ? <Ionicons name="trophy" size={size * 0.45} color="#FFD34D" />
        : <MaterialCommunityIcons name="brain" size={size * 0.5} color="#fff" />}
    </LinearGradient>
  );
}
