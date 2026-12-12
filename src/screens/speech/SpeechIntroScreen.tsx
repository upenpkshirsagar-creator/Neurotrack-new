import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getRecordingPermissionsAsync } from 'expo-audio';
import { Button, Header, Screen } from '../../components/ui';
import { img } from '../../components/illustrations';
import { colors, radius, type } from '../../theme';
import type { RootProps } from '../../navigation/types';

const POINTS = ['Takes about 2 minutes', 'No right or wrong answers', 'We analyze speaking patterns'];

export default function SpeechIntroScreen({ navigation }: RootProps<'SpeechIntro'>) {
  const begin = async () => {
    try {
      const p = await getRecordingPermissionsAsync();
      navigation.navigate(p.granted ? 'SpeechTest' : 'MicPermission');
    } catch {
      navigation.navigate('MicPermission');
    }
  };
  return (
    <Screen bg="#fff">
      <Header title="Speech Test" onBack={() => navigation.goBack()} />
      <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 60 }}>
        <View style={{ alignItems: 'center' }}>
          <Image source={img.brainMic} style={{ width: 220, height: 160 }} resizeMode="contain" />
          <Text style={[type.h2, { fontSize: 20, textAlign: 'center', marginTop: 16, lineHeight: 28 }]}>
            {"We'll ask you a few"}{'\n'}simple questions.
          </Text>
        </View>
        <View style={styles.list}>
          {POINTS.map((p) => (
            <View key={p} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="checkmark-circle-outline" size={18} color={colors.purple} />
              <Text style={{ marginLeft: 10, color: colors.textSecondary, fontSize: 14 }}>{p}</Text>
            </View>
          ))}
        </View>
        <Button title="Begin" variant="purple" arrow onPress={begin} style={{ marginTop: 20 }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: '#FAF9FF', borderRadius: radius.lg, padding: 16, gap: 14, marginTop: 24 },
});
