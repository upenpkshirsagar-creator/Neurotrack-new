import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, Header, Screen } from '../../components/ui';
import { img } from '../../components/illustrations';
import { useConfirm } from '../../components/confirm';
import { colors, type } from '../../theme';
import { useApp, DEFAULT_NAME } from '../../state/AppContext';
import { LANGS, useT } from '../../i18n';
import type { TabProps } from '../../navigation/types';

export default function ProfileScreen({ navigation }: TabProps<'Profile'>) {
  const { user, memoryResults, speechResults, signOut, resetAll } = useApp();
  const { t, lang, setLang } = useT();
  const ask = useConfirm();

  const toStart = () => navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Splash' }] });

  const isGuest = !user || user.provider === 'guest';
  const rows: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }[] = [
    { icon: 'stats-chart-outline', label: t('prof.tests'), value: String(memoryResults.length + speechResults.length) },
    { icon: 'call-outline', label: t('prof.phone'), value: user && 'phone' in user && user.phone ? `+91 ${user.phone}` : '—' },
    { icon: 'shield-checkmark-outline', label: t('prof.signedIn'), value: user ? user.provider : '—' },
  ];

  return (
    <Screen scroll edges={['top']}>
      <Header title={t('prof.title')} />
      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <Image source={img.homeAvatar} style={{ width: 88, height: 88, borderRadius: 44 }} />
        <Text style={[type.h2, { marginTop: 12 }]}>{isGuest ? `${user?.name ?? DEFAULT_NAME}` : user?.name}</Text>
        {isGuest && <Text style={type.small}>{t('prof.guest')}</Text>}
      </View>

      <Card style={{ marginTop: 20, paddingVertical: 4 }}>
        {rows.map((r, i) => (
          <View key={r.label} style={[styles.row, i > 0 && styles.divider]}>
            <Ionicons name={r.icon} size={18} color={colors.textSecondary} />
            <Text style={[type.body, { flex: 1, marginLeft: 12, color: colors.text }]}>{r.label}</Text>
            <Text style={type.body}>{r.value}</Text>
          </View>
        ))}
      </Card>

      <Card style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <Ionicons name="language-outline" size={18} color={colors.textSecondary} />
          <Text style={[type.body, { flex: 1, marginLeft: 12, color: colors.text }]}>{t('prof.language')}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {LANGS.map((l) => {
            const on = l.key === lang;
            return (
              <Pressable key={l.key} onPress={() => setLang(l.key)} style={[styles.lang, on && styles.langOn]} accessibilityState={{ selected: on }}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: on ? '#fff' : colors.text }}>{l.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={{ marginTop: 16, paddingVertical: 4 }}>
        {isGuest && (
          <Pressable style={styles.row} onPress={() => navigation.navigate('SaveProgress')}>
            <Ionicons name="save-outline" size={18} color={colors.primary} />
            <Text style={[type.body, { flex: 1, marginLeft: 12, color: colors.primary }]}>{t('prof.save')}</Text>
          </Pressable>
        )}
        {!isGuest && (
          <Pressable
            style={styles.row}
            onPress={() => ask({ title: 'Sign out', message: 'Your results stay on this device.', confirmText: 'Sign out', destructive: true }, () => { signOut(); toStart(); })}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.text} />
            <Text style={[type.body, { flex: 1, marginLeft: 12, color: colors.text }]}>{t('prof.signOut')}</Text>
          </Pressable>
        )}
        <Pressable
          style={[styles.row, styles.divider]}
          onPress={() => ask({ title: 'Reset app data', message: 'This deletes all results and restarts onboarding.', confirmText: 'Reset app data', destructive: true }, () => { resetAll(); toStart(); })}
        >
          <Ionicons name="trash-outline" size={18} color={colors.danger} />
          <Text style={[type.body, { flex: 1, marginLeft: 12, color: colors.danger }]}>{t('prof.reset')}</Text>
        </Pressable>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  lang: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  langOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
