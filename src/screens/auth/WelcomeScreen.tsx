import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Logo, Screen } from '../../components/ui';
import { img } from '../../components/illustrations';
import { colors, type } from '../../theme';
import { useApp } from '../../state/AppContext';
import type { RootProps } from '../../navigation/types';

export default function WelcomeScreen({ navigation }: RootProps<'Welcome'>) {
  const { continueAsGuest } = useApp();

  const start = () => {
    continueAsGuest();
    navigation.reset({ index: 1, routes: [{ name: 'Main' }, { name: 'MemoryTest' }] });
  };

  return (
    <Screen scroll>
      <View style={{ alignItems: 'center', paddingTop: 48 }}>
        <Logo size={24} />
        <Text style={[type.h1, { marginTop: 20 }]}>Good to see you!</Text>
        <Text style={[type.body, { textAlign: 'center', marginTop: 6 }]}>Keep your brain active{'\n'}with quick memory tests</Text>
        <Image source={img.grandmaThumbs} style={{ width: 240, height: 250, marginTop: 16 }} resizeMode="contain" />
        <View style={{ alignSelf: 'stretch', paddingHorizontal: 24, marginTop: 16, gap: 10 }}>
          {['Takes less than 2 minutes', 'Track your brain health daily'].map((s) => (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} style={{ backgroundColor: '#fff', borderRadius: 8 }} />
              <Text style={[type.body, { marginLeft: 8, color: colors.text }]}>{s}</Text>
            </View>
          ))}
        </View>
      </View>
      <Button title="Start Brain Check" arrow onPress={start} style={{ marginTop: 28 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 14 }}>
        <Text style={type.body}>Already have an account ? </Text>
        <Pressable onPress={() => navigation.navigate('Phone')} hitSlop={8}>
          <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 15 }}>Login</Text>
        </Pressable>
      </View>
      <Text style={[type.small, { textAlign: 'center', marginTop: 6 }]}>• No signup required • Your data stays private</Text>
    </Screen>
  );
}
