import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Header, Screen, useCountdown } from '../../components/ui';
import { colors, radius, type } from '../../theme';
import { sendOtp, verifyOtp } from '../../data/api';
import { useApp } from '../../state/AppContext';
import type { RootProps } from '../../navigation/types';

const LEN = 4;

export default function OtpScreen({ navigation, route }: RootProps<'Otp'>) {
  const { phone } = route.params;
  const { signIn } = useApp();
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(''));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendKey, setResendKey] = useState(0);
  const left = useCountdown(30, true, undefined, resendKey);
  const refs = useRef<(React.ComponentRef<typeof TextInput> | null)[]>([]);
  const code = digits.join('');

  const setDigit = (i: number, v: string) => {
    const clean = v.replace(/\D/g, '');
    const next = [...digits];
    if (clean.length > 1) {
      // Pasted code: spread across boxes.
      clean.slice(0, LEN - i).split('').forEach((c, k) => { next[i + k] = c; });
      setDigits(next);
      refs.current[Math.min(LEN - 1, i + clean.length)]?.focus();
      return;
    }
    next[i] = clean;
    setDigits(next);
    if (clean && i < LEN - 1) refs.current[i + 1]?.focus();
  };

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      const u = await verifyOtp(phone, code);
      signIn(u);
      navigation.reset({ index: 0, routes: [{ name: 'AllSet' }] });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setDigits(Array(LEN).fill(''));
    setError('');
    await sendOtp(phone).catch(() => {});
    setResendKey((k) => k + 1);
    refs.current[0]?.focus();
  };

  return (
    <Screen>
      <Header onBack={() => navigation.goBack()} />
      <Text style={[type.h1, { marginTop: 72 }]}>Enter OTP</Text>
      <Text style={[type.body, { marginTop: 8 }]}>We&apos;ve sent a 4 - digit code to</Text>
      <Text style={{ marginTop: 6, fontWeight: '600', color: colors.text, fontSize: 15 }}>+91 {phone}</Text>
      <View style={styles.row}>
        {digits.map((d, i) => (
          <TextInput
            key={i}
            ref={(r) => { refs.current[i] = r; }}
            value={d}
            onChangeText={(v) => setDigit(i, v)}
            onKeyPress={({ nativeEvent }) => {
              if (nativeEvent.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus();
            }}
            keyboardType="number-pad"
            maxLength={i === 0 ? LEN : 1}
            autoFocus={i === 0}
            style={[styles.box, { borderColor: error ? colors.danger : d ? colors.primary : colors.border }]}
            accessibilityLabel={`Digit ${i + 1}`}
          />
        ))}
      </View>
      {!!error && <Text style={{ color: colors.danger, marginTop: 8, fontSize: 13 }}>{error}</Text>}
      <Button title="Continue" arrow onPress={submit} loading={loading} disabled={code.length !== LEN} style={{ marginTop: 16 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 12 }}>
        <Text style={type.small}>Didn&apos;t receive OTP, </Text>
        {left === 0 ? (
          <Pressable onPress={resend} hitSlop={8}>
            <Text style={{ color: colors.primary, fontWeight: '600' }}>Resend</Text>
          </Pressable>
        ) : (
          <Text style={type.small}>Retry in {left} sec</Text>
        )}
      </View>
      <Text style={[type.small, { textAlign: 'center', marginTop: 24 }]}>Demo mode: any 4-digit code works</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 28, gap: 12 },
  box: {
    flex: 1, flexBasis: 0, minWidth: 0, height: 60, outlineStyle: 'none', borderRadius: radius.md, backgroundColor: '#fff',
    borderWidth: 1, borderColor: colors.border, textAlign: 'center', fontSize: 22, fontWeight: '600', color: colors.text,
  } as any,
});
