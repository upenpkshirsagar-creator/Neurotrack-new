import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Screen } from '../../components/ui';
import { colors } from '../../theme';
import { useApp } from '../../state/AppContext';
import { useT } from '../../i18n';
import type { RootProps } from '../../navigation/types';

/** Optional last onboarding step: ask how to greet the user instead of guessing a name. */
export default function NameScreen({ navigation }: RootProps<'Name'>) {
  const { t } = useT();
  const { continueAsGuest } = useApp();
  const [name, setName] = useState('');
  const [focused, setFocused] = useState(false);
  const trimmed = name.trim();

  const finish = (value?: string) => {
    continueAsGuest(value);
    navigation.reset({ index: 0, routes: [{ name: 'Main', params: { screen: 'Home' } }] });
  };

  return (
    <Screen bg="#fff">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.top}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => finish()} hitSlop={12} accessibilityRole="button">
            <Text style={styles.skip}>{t('name.skip')}</Text>
          </Pressable>
        </View>

        <View style={{ flex: 1 }}>
          <View style={styles.badge}><Text style={{ fontSize: 30 }}>👋</Text></View>
          <Text style={styles.title} accessibilityRole="header">{t('name.title')}</Text>
          <Text style={styles.sub}>{t('name.sub')}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('name.ph')}
            placeholderTextColor="#6E7891"
            autoFocus
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
            maxLength={24}
            returnKeyType="done"
            onSubmitEditing={() => trimmed && finish(trimmed)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[styles.input, focused && styles.inputFocused]}
            accessibilityLabel={t('name.ph')}
          />
        </View>

        <Button title={t('name.cta')} arrow disabled={!trimmed} onPress={() => finish(trimmed)} style={{ marginBottom: 12 }} />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, marginBottom: 28 },
  skip: { color: colors.cta, fontSize: 15, fontWeight: '600' },
  badge: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#E8F0FF', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  sub: { fontSize: 15, lineHeight: 22, color: '#5F6680', marginTop: 8 },
  input: {
    marginTop: 28, height: 56, borderRadius: 16, borderWidth: 1.5, borderColor: '#E1E5EE', backgroundColor: '#F7F8FC',
    paddingHorizontal: 18, fontSize: 18, fontWeight: '600', color: colors.text,
  },
  inputFocused: { borderColor: colors.cta, backgroundColor: '#fff' },
});
