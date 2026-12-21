import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { Header, Pill, ProgressBar, Screen, fmtTime, nativeDriver } from '../../components/ui';
import { img } from '../../components/illustrations';
import { useConfirm } from '../../components/confirm';
import { SPEECH_METRICS, SPEECH_QUESTIONS } from '../../data/mockData';
import { analyzeSpeech, SpeechAnswer } from '../../data/api';
import { NoSpeechError } from '../../data/ai';
import { useT } from '../../i18n';
import { useApp } from '../../state/AppContext';
import { colors, radius, type } from '../../theme';
import type { RootProps } from '../../navigation/types';

type Phase = 'ready' | 'recording' | 'analyzing';
const METRIC_ICONS = ['mic-outline', 'speedometer-outline', 'book-outline', 'time-outline', 'link-outline'] as const;
const BARS = 36;

function MicButton({ onPress, recording, disabled }: { onPress: () => void; recording?: boolean; disabled?: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.ease), useNativeDriver: nativeDriver }));
    a.start();
    return () => a.stop();
  }, [pulse]);
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel="Microphone" style={{ alignItems: 'center', justifyContent: 'center', width: 170, height: 170 }}>
      <Animated.View style={[styles.ring, { width: 170, height: 170, borderRadius: 85, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }]} />
      <View style={[styles.ring, { width: 130, height: 130, borderRadius: 65, backgroundColor: '#E6DCFD' }]} />
      <View style={styles.micCore}>
        <Ionicons name={recording ? 'stop' : 'mic-outline'} size={40} color="#fff" />
      </View>
    </Pressable>
  );
}

function Waveform({ levels, active }: { levels: number[]; active: boolean }) {
  return (
    <View style={styles.wave}>
      {levels.map((l, i) => (
        <View key={i} style={{ width: 3, borderRadius: 2, height: 6 + l * 60, backgroundColor: colors.purple, opacity: active ? (i % 2 ? 0.45 : 1) : 0.55 }} />
      ))}
    </View>
  );
}

export default function SpeechTestScreen({ navigation }: RootProps<'SpeechTest'>) {
  const { addSpeechResult } = useApp();
  const ask = useConfirm();
  const { t, lang } = useT();
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const recState = useAudioRecorderState(recorder, 100);
  const [phase, setPhase] = useState<Phase>('ready');
  const [qi, setQi] = useState(0);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [practice, setPractice] = useState(false);
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0.1));
  const [analyzed, setAnalyzed] = useState(0);
  const answers = useRef<SpeechAnswer[]>([]);
  const startedAt = useRef(0);
  const q = SPEECH_QUESTIONS[qi];

  // Tick the answer timer and the waveform.
  useEffect(() => {
    if (phase !== 'recording' || paused) return;
    const id = setInterval(() => {
      setElapsed((e) => e + 0.1);
      setLevels((ls) => {
        const m = recState.metering;
        const lvl = !practice && typeof m === 'number' ? Math.max(0.05, Math.min(1, (m + 60) / 60)) : 0.15 + Math.random() * 0.7 * Math.random();
        return [...ls.slice(1), lvl];
      });
    }, 100);
    return () => clearInterval(id);
  }, [phase, paused, practice, recState.metering]);

  useEffect(() => {
    if (phase === 'recording' && elapsed >= q.seconds) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed]);

  const start = async () => {
    setElapsed(0);
    setPaused(false);
    setLevels(Array(BARS).fill(0.1));
    startedAt.current = Date.now();
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setPractice(false);
    } catch {
      setPractice(true);
    }
    setPhase('recording');
  };

  const stopRec = async (): Promise<string | null> => {
    if (practice) return null;
    try {
      await recorder.stop();
      return recorder.uri ?? null;
    } catch {
      return null;
    }
  };

  const finish = async () => {
    if (phase !== 'recording') return;
    const uri = await stopRec();
    answers.current.push({ questionId: q.id, durationMs: Math.round(elapsed * 1000), uri });
    if (qi + 1 < SPEECH_QUESTIONS.length) {
      setQi(qi + 1);
      setPhase('ready');
      setElapsed(0);
      return;
    }
    setPhase('analyzing');
    setAnalyzed(0);
    const id = setInterval(() => setAnalyzed((a) => Math.min(SPEECH_METRICS.length, a + 1)), 450);
    let res;
    try {
      [res] = await Promise.all([analyzeSpeech(answers.current, lang), new Promise((r) => setTimeout(r, 450 * (SPEECH_METRICS.length + 1)))]);
    } catch (e) {
      clearInterval(id);
      if (!(e instanceof NoSpeechError)) throw e;
      // Nothing usable was recorded: don't save a misleading score, let the user retry.
      ask({ title: t('ai.noSpeechTitle'), message: t('ai.noSpeechMsg'), confirmText: t('ai.tryAgain'), cancelText: t('prof.cancel') },
        () => navigation.replace('SpeechTest'), () => navigation.goBack());
      return;
    }
    clearInterval(id);
    addSpeechResult(res);
    navigation.replace('SpeechResults', { resultId: res.id });
  };

  const togglePause = () => {
    if (!practice) {
      try {
        if (paused) recorder.record();
        else recorder.pause();
      } catch { /* ignore */ }
    }
    setPaused((p) => !p);
  };

  const leave = async () => {
    if (phase === 'recording') await stopRec();
    navigation.goBack();
  };
  const quit = () => ask({ title: 'Quit test?', message: 'Your answers will be discarded.', confirmText: 'Quit', cancelText: 'Continue test', destructive: true }, leave);

  if (phase === 'analyzing') {
    return (
      <Screen bg="#fff">
        <Header title="Speech Test" />
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <View style={styles.micCore}><Ionicons name="pulse-outline" size={40} color="#fff" /></View>
          <Text style={[type.h3, { marginTop: 16 }]}>Analyzing your response...</Text>
        </View>
        <View style={{ marginTop: 24, gap: 18, paddingHorizontal: 12 }}>
          {SPEECH_METRICS.map((m, i) => {
            const done = i < analyzed;
            return (
              <View key={m} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={[styles.metricIcon, { backgroundColor: done ? colors.purple : '#F3EEFE' }]}>
                  <Ionicons name={done ? 'checkmark' : METRIC_ICONS[i]} size={14} color={done ? '#fff' : colors.purple} />
                </View>
                <Text style={{ marginLeft: 14, color: done ? colors.text : colors.muted, fontSize: 14 }}>{m}</Text>
              </View>
            );
          })}
        </View>
        <View style={{ marginTop: 28, paddingHorizontal: 12 }}>
          <ProgressBar value={analyzed / SPEECH_METRICS.length} color={colors.purple} track="#EEEAF8" />
        </View>
      </Screen>
    );
  }

  const left = Math.max(0, Math.ceil(q.seconds - elapsed));
  const recording = phase === 'recording';

  return (
    <Screen bg="#fff" scroll>
      <Header backIcon="close" onBack={quit} title={`Question ${qi + 1} of ${SPEECH_QUESTIONS.length}`} />
      <View style={{ marginTop: 12 }}>
        <ProgressBar value={(qi + (recording ? Math.min(1, elapsed / q.seconds) : 0)) / SPEECH_QUESTIONS.length} color={colors.purple} track="#EEEAF8" />
      </View>
      <Pill icon="timer-outline" text={`${recording ? left : q.seconds} sec`} style={{ alignSelf: 'center', marginTop: 20 }} />

      <View style={{ alignItems: 'center', marginTop: 20 }}>
        <Text style={styles.quote}>“</Text>
        <Text style={styles.prompt}>{q.prompt}</Text>
      </View>
      {q.image && <Image source={img.landscape} style={styles.picture} resizeMode="cover" />}

      {!recording ? (
        <View style={{ alignItems: 'center', marginTop: 16 }}>
          {qi === 0 && !q.image && <Image source={img.brainMic} style={{ width: 220, height: 150 }} resizeMode="contain" />}
          {qi === 0 && <Text style={[type.body, { marginTop: 8, textAlign: 'center' }]}>Take a deep breath. Speak naturally.</Text>}
          <MicButton onPress={start} />
          <Text style={{ marginTop: 8, fontWeight: '600', color: colors.purple }}>Tap mic to start</Text>
        </View>
      ) : (
        <>
          <Waveform levels={levels} active={!paused} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={[styles.recDot, { backgroundColor: paused ? colors.muted : colors.danger }]} />
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>{paused ? 'Paused' : 'Recording...'}</Text>
            </View>
            <Text style={{ fontSize: 13, color: colors.muted }}>{fmtTime(Math.floor(elapsed))}</Text>
          </View>
          {practice && <Text style={[type.small, { color: colors.warning, marginTop: 8 }]}>Couldn&apos;t start the microphone — continuing in practice mode (timing only).</Text>}
          <View style={styles.controls}>
            <Pressable style={styles.control} onPress={togglePause}>
              <Ionicons name={paused ? 'play-outline' : 'pause-outline'} size={26} color={colors.purple} />
              <Text style={styles.controlText}>{paused ? 'Resume' : 'Pause'}</Text>
            </Pressable>
            <View style={{ width: 1, backgroundColor: colors.border }} />
            <Pressable style={styles.control} onPress={finish}>
              <Ionicons name="stop-outline" size={26} color={colors.danger} />
              <Text style={styles.controlText}>{qi + 1 < SPEECH_QUESTIONS.length ? 'Next Question' : 'Finish'}</Text>
            </Pressable>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', backgroundColor: '#F3EEFE' },
  micCore: {
    width: 96, height: 96, borderRadius: 48, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.purple, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
  quote: { fontSize: 40, color: colors.purple, fontWeight: '800', marginTop: 12, height: 40 },
  prompt: { textAlign: 'center', fontSize: 19, fontWeight: '600', color: colors.text, lineHeight: 28, marginTop: 8 },
  picture: { width: '100%', height: 170, borderRadius: radius.lg, marginTop: 16 },
  wave: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 70, marginTop: 24 },
  recDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  controls: { flexDirection: 'row', borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, marginTop: 24, paddingVertical: 16 },
  control: { flex: 1, alignItems: 'center', gap: 6 },
  controlText: { fontSize: 12, fontWeight: '600', color: colors.text },
  metricIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
