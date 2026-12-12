import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui';
import { img } from '../../components/illustrations';
import { colors, radius, shadow, type } from '../../theme';
import { signInWithGoogle } from '../../data/api';
import { useApp } from '../../state/AppContext';
import type { RootProps } from '../../navigation/types';

function Option({ icon, iconColor, title, subtitle, onPress, loading }: {
  icon: keyof typeof Ionicons.glyphMap; iconColor?: string; title: string; subtitle?: string; onPress: () => void; loading?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={loading} style={({ pressed }) => [styles.option, pressed && { opacity: 0.8 }]}>
      <Ionicons name={icon} size={20} color={iconColor ?? colors.primary} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ fontSize: 15, fontWeight: '500', color: colors.text }}>{title}</Text>
        {!!subtitle && <Text style={[type.small, { marginTop: 2 }]}>{subtitle}</Text>}
      </View>
      {loading ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="chevron-forward" size={18} color={colors.muted} />}
    </Pressable>
  );
}

export default function SaveProgressScreen({ navigation }: RootProps<'SaveProgress'>) {
  const { signIn } = useApp();
  const [loading, setLoading] = useState(false);

  const google = async () => {
    setLoading(true);
    try {
      const u = await signInWithGoogle();
      signIn(u);
      navigation.replace('AllSet');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 80 }}>
        <View style={{ alignItems: 'center' }}>
          <Image source={img.shield} style={{ width: 120, height: 120 }} resizeMode="contain" />
          <Text style={[type.h1, { marginTop: 16 }]}>Save Your Progress</Text>
          <Text style={[type.body, { textAlign: 'center', marginTop: 8 }]}>Track your scores and get insights over time.</Text>
        </View>
        <View style={{ marginTop: 28, gap: 12 }}>
          <Option icon="call-outline" title="Continue with phone number" subtitle="OTP login, No password needed" onPress={() => navigation.navigate('Phone')} />
          <Option icon="logo-google" iconColor="#EA4335" title="Use your Google account" onPress={google} loading={loading} />
        </View>
        <Pressable onPress={() => navigation.navigate('Welcome')} style={{ alignSelf: 'center', marginTop: 28 }} hitSlop={10}>
          <Text style={{ color: colors.primary, fontWeight: '500' }}>Skip for now</Text>
        </Pressable>
        <Text style={[type.small, { textAlign: 'center', marginTop: 24 }]}>Takes less than 10 seconds • Your data stays private</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: radius.md, ...shadow },
});
