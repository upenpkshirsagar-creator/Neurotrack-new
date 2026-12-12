import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { nativeDriver } from './ui';

export type Pos = [number, number];
export type Line = { from: Pos; to: Pos; color: string };

const INK = '#141A3A';

/** Snap a drag from `a` towards `b` onto the nearest of the 8 straight directions, inside the grid. */
export function snapLine(a: Pos, b: Pos, rows: number, cols: number): Pos {
  const dr = b[0] - a[0];
  const dc = b[1] - a[1];
  if (dr === 0 && dc === 0) return a;
  const ang = Math.atan2(dr, dc);
  const step = Math.round(ang / (Math.PI / 4));
  const sr = Math.round(Math.sin((step * Math.PI) / 4));
  const sc = Math.round(Math.cos((step * Math.PI) / 4));
  let len = Math.max(Math.abs(dr), Math.abs(dc));
  while (len > 0) {
    const r = a[0] + sr * len;
    const c = a[1] + sc * len;
    if (r >= 0 && r < rows && c >= 0 && c < cols) return [r, c];
    len -= 1;
  }
  return a;
}

/** Cells covered by a straight line, start to end inclusive. */
export function lineCells(a: Pos, b: Pos): Pos[] {
  const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
  const sr = Math.sign(b[0] - a[0]);
  const sc = Math.sign(b[1] - a[1]);
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + sr * i, a[1] + sc * i] as Pos);
}

function Capsule({ line, cell, opacity = 1 }: { line: Line; cell: number; opacity?: number }) {
  const ax = line.from[1] * cell + cell / 2;
  const ay = line.from[0] * cell + cell / 2;
  const bx = line.to[1] * cell + cell / 2;
  const by = line.to[0] * cell + cell / 2;
  const thick = cell * 0.78;
  const len = Math.hypot(bx - ax, by - ay) + thick;
  const deg = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: (ax + bx) / 2 - len / 2,
        top: (ay + by) / 2 - thick / 2,
        width: len,
        height: thick,
        borderRadius: thick / 2,
        backgroundColor: line.color,
        opacity,
        transform: [{ rotate: `${deg}deg` }],
      }}
    />
  );
}

/** Animated pointer that slides along a line to show the drag gesture. */
function DragHint({ from, to, cell }: { from: Pos; to: Pos; cell: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: nativeDriver }),
      Animated.delay(350),
      Animated.timing(v, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.cubic), useNativeDriver: nativeDriver }),
      Animated.delay(500),
    ]));
    a.start();
    return () => a.stop();
  }, [v]);
  const x0 = from[1] * cell + cell * 0.35;
  const y0 = from[0] * cell + cell * 0.55;
  const x1 = to[1] * cell + cell * 0.35;
  const y1 = to[0] * cell + cell * 0.55;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: 0, top: 0,
        opacity: v.interpolate({ inputRange: [0, 0.05, 0.95, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [x0, x1] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [y0, y1] }) },
        ],
      }}
    >
      <MaterialCommunityIcons name="hand-pointing-up" size={cell * 0.95} color="#5B4CFF" style={styles.handShadow} />
    </Animated.View>
  );
}

export default function LetterGrid({
  rows, cell, found, onSelect, disabled, hint, selectColor = 'rgba(91,76,255,0.28)',
}: {
  rows: string[]; cell: number; found: Line[]; disabled?: boolean;
  /** Return true to keep the selection (word found); false flashes it red. */
  onSelect: (from: Pos, to: Pos, word: string) => boolean;
  hint?: { from: Pos; to: Pos } | null;
  selectColor?: string;
}) {
  const nRows = rows.length;
  const nCols = rows[0]?.length ?? 0;
  const [sel, setSel] = useState<{ from: Pos; to: Pos } | null>(null);
  const [miss, setMiss] = useState<Line | null>(null);
  const start = useRef<{ pos: Pos; x: number; y: number } | null>(null);
  const latest = useRef<{ from: Pos; to: Pos } | null>(null);
  const props = useRef({ onSelect, disabled, rows });
  props.current = { onSelect, disabled, rows };

  const cellAt = (x: number, y: number): Pos => [
    Math.max(0, Math.min(nRows - 1, Math.floor(y / cell))),
    Math.max(0, Math.min(nCols - 1, Math.floor(x / cell))),
  ];

  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !props.current.disabled,
    onMoveShouldSetPanResponder: () => !props.current.disabled,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      const { locationX, locationY } = e.nativeEvent;
      const pos = cellAt(locationX, locationY);
      start.current = { pos, x: locationX, y: locationY };
      latest.current = { from: pos, to: pos };
      setSel(latest.current);
    },
    onPanResponderMove: (_, g) => {
      if (!start.current) return;
      const raw = cellAt(start.current.x + g.dx, start.current.y + g.dy);
      const to = snapLine(start.current.pos, raw, nRows, nCols);
      const prev = latest.current;
      if (!prev || prev.to[0] !== to[0] || prev.to[1] !== to[1]) {
        latest.current = { from: start.current.pos, to };
        setSel(latest.current);
      }
    },
    onPanResponderRelease: () => {
      const s = latest.current;
      start.current = null;
      latest.current = null;
      setSel(null);
      if (!s) return;
      const cells = lineCells(s.from, s.to);
      if (cells.length < 2) return;
      const word = cells.map(([r, c]) => props.current.rows[r][c]).join('');
      const ok = props.current.onSelect(s.from, s.to, word);
      if (!ok) {
        setMiss({ ...s, color: 'rgba(240,68,56,0.3)' });
        setTimeout(() => setMiss(null), 450);
      }
    },
    onPanResponderTerminate: () => {
      start.current = null;
      latest.current = null;
      setSel(null);
    },
  }), [cell, nRows, nCols]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={{ width: cell * nCols, height: cell * nRows }} {...responder.panHandlers}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {found.map((l, i) => <Capsule key={i} line={l} cell={cell} opacity={0.9} />)}
        {miss && <Capsule line={miss} cell={cell} />}
        {sel && <Capsule line={{ ...sel, color: selectColor }} cell={cell} />}
      </View>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row' }}>
            {row.split('').map((ch, c) => (
              <View key={c} style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={[styles.letter, { fontSize: cell * 0.46 }]}>{ch}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
      {hint && !sel && <DragHint from={hint.from} to={hint.to} cell={cell} />}
    </View>
  );
}

const styles = StyleSheet.create({
  letter: { fontWeight: '700', color: INK },
  handShadow: { textShadowColor: 'rgba(255,255,255,0.9)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 0 } },
});
