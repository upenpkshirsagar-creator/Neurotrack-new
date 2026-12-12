import React, { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import { Button, Screen } from '../../components/ui';
import { colors, type } from '../../theme';
import type { RootProps } from '../../navigation/types';

export default function MicPermissionScreen({ navigation }: RootProps<'MicPermission'>) {
  const [loading, setLoading] = useState(false);
  const [denied, setDenied] = useState(false);

  const allow = async () => {
    setLoading(true);
    try {
      const p = await requestRecordingPermissionsAsync();
      if (p.granted) navigation.replace('SpeechTest');
      else setDenied(true);
    } catch {
      setDenied(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen bg="#fff">
      <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 40 }}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: '#F3EEFE', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="mic-outline" size={52} color={colors.purple} />
          </View>
          <Text style={[type.h2, { fontSize: 20, marginTop: 28 }]}>Allow microphone access</Text>
          <Text style={[type.body, { textAlign: 'center', marginTop: 16, paddingHorizontal: 24 }]}>
            We need access to your microphone to record your responses during the test.
          </Text>
          {denied && (
            <Text style={{ color: colors.danger, textAlign: 'center', marginTop: 16, fontSize: 13 }}>
              Microphone access was blocked. Enable it in your device settings, then try again.
            </Text>
          )}
        </View>
        <Button title={denied ? 'Try Again' : 'Allow Microphone'} variant="purple" onPress={allow} loading={loading} style={{ marginTop: 80 }} />
        {denied && (
          <>
            <Button title="Continue without microphone" variant="outline" onPress={() => navigation.replace('SpeechTest')} style={{ marginTop: 10 }} />
            <Button title="Open Settings" variant="ghost" onPress={() => Linking.openSettings()} style={{ marginTop: 4 }} />
          </>
        )}
        <Pressable onPress={() => navigation.goBack()} style={{ alignSelf: 'center', marginTop: 16 }} hitSlop={10}>
          <Text style={{ color: colors.muted, fontSize: 15 }}>Not Now</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
