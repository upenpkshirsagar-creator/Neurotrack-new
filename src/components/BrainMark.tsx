import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';
import { img } from './illustrations';

const RATIO = 207 / 226;

/** NeuroTrack outline brain mark. `color` tints it (white by default). */
export default function BrainMark({ size, color = '#fff', style }: { size: number; color?: string; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={img.brainOutline}
      style={[{ width: size, height: size * RATIO, tintColor: color }, style]}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
    />
  );
}
