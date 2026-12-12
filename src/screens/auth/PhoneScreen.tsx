import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Header, Screen } from '../../components/ui';
import { colors, radius, type } from '../../theme';
import { sendOtp } from '../../data/api';
import type { RootProps } from '../../navigation/types';

export default function PhoneScreen({ navigation }: RootProps<'Phone'>) {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      await sendOtp(phone);
      navigation.navigate('Otp', { phone });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Header onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Text style={[type.h1, { marginTop: 72 }]}>Enter Your Phone Number</Text>
        <Text style={[type.body, { marginTop: 8 }]}>We will send you 4 digit OTP</Text>
        <View style={[styles.input, { borderColor: error ? colors.danger : colors.border }]}>
          <Text style={{ color: colors.text, fontSize: 15 }}>+91</Text>
          <View style={styles.divider} />
          <TextInput
            value={phone}
            onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
            placeholder="Phone Number"
            placeholderTextColor={colors.muted}
            keyboardType="phone-pad"
            autoFocus
            onSubmitEditing={submit}
            style={styles.textInput}
            accessibilityLabel="Phone number"
          />
        </View>
        {!!error && <Text style={{ color: colors.danger, marginTop: 8, fontSize: 13 }}>{error}</Text>}
        <Button title="Get OTP" arrow onPress={submit} loading={loading} disabled={phone.length !== 10} style={{ marginTop: 16 }} />
        <Text style={[type.small, { textAlign: 'center', marginTop: 12 }]}>We never share your number with anyone</Text>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { marginTop: 32, height: 56, borderRadius: radius.md, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  divider: { width: 1, height: 20, backgroundColor: colors.border, marginHorizontal: 12 },
  textInput: { flex: 1, fontSize: 16, color: colors.text, height: '100%', outlineStyle: 'none' } as any,
});
