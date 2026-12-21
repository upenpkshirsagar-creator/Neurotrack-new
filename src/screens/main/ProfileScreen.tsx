import React, { useCallback, useState } from 'react';
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Button, FadeIn } from '../../components/ui';
import { aiConsent, isRelaxed, setAiConsent, setRelaxed } from '../../data/settings';
import { aiConfigured } from '../../data/ai';
import BrainMark from '../../components/BrainMark';
import { img } from '../../components/illustrations';
import { useConfirm } from '../../components/confirm';
import { clearGameHistory, dayKey, dayStreak, GameStats, loadGameStats, loadPlayDays } from '../../data/gameStats';
import { resetTutorials } from '../../data/tutorial';
import { colors, radius, shadow, type } from '../../theme';
import { useApp, firstName } from '../../state/AppContext';
import { LANGS, useT } from '../../i18n';
import type { TabProps } from '../../navigation/types';

type IconName = keyof typeof Ionicons.glyphMap;
const VERSION = '1.0.0';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function Row({ icon, tint, soft, label, sub, value, onPress, danger, last, chevron = !!onPress }: {
  icon: IconName; tint: string; soft: string; label: string; sub?: string; value?: string;
  onPress?: () => void; danger?: boolean; last?: boolean; chevron?: boolean;
}) {
  const body = (
    <>
      <View style={[styles.rowIcon, { backgroundColor: soft }]}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={[styles.rowLabel, danger && { color: colors.danger }]}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {chevron && <Ionicons name="chevron-forward" size={18} color="#C0C6D4" style={{ marginLeft: 6 }} />}
    </>
  );
  const style = [styles.row, !last && styles.rowDivider];
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => [...style, pressed && { backgroundColor: '#F7F8FC' }]} accessibilityRole="button">
      {body}
    </Pressable>
  ) : (
    <View style={style}>{body}</View>
  );
}

export default function ProfileScreen({ navigation }: TabProps<'Profile'>) {
  const { user, memoryResults, speechResults, signOut, resetAll, setName } = useApp();
  const [relaxed, setRelaxedState] = useState(isRelaxed);
  const [editing, setEditing] = useState<string | null>(null);
  const toggleRelaxed = (v: boolean) => { setRelaxedState(v); setRelaxed(v); };
  const [ai, setAiState] = useState(() => aiConsent() === true);
  const toggleAi = (v: boolean) => { setAiState(v); setAiConsent(v); };
  const saveName = () => { if (editing?.trim()) setName(editing); setEditing(null); };
  const { t, lang, setLang } = useT();
  const ask = useConfirm();
  const [stats, setStats] = useState<GameStats>({});
  const [days, setDays] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([loadGameStats(), loadPlayDays()]).then(([s, d]) => { setStats(s); setDays(d); });
  }, []);
  useFocusEffect(useCallback(() => { load(); setNotice(null); }, [load]));

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const isGuest = !user || user.provider === 'guest';
  const name = (firstName(user) ? user?.name?.trim() : null) || t('prof.guest');
  const testDays = [...memoryResults, ...speechResults].map((r) => dayKey(new Date(r.date)));
  const streak = dayStreak([...new Set([...days, ...testDays])]);
  const plays = Object.values(stats).reduce((s, g) => s + g.plays, 0) + memoryResults.length + speechResults.length;
  const best = Object.values(stats).reduce((m, g) => Math.max(m, g.best), 0);
  const phone = user && 'phone' in user && user.phone ? `+91 ${user.phone}` : '—';
  const provider = user ? user.provider.charAt(0).toUpperCase() + user.provider.slice(1) : '—';

  const toStart = () => navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Splash' }] });

  const reset = () => ask(
    { title: t('prof.resetTitle'), message: t('prof.resetMsg'), confirmText: t('prof.reset'), cancelText: t('prof.cancel'), destructive: true },
    async () => {
      await Promise.all([clearGameHistory(), resetTutorials()]);
      resetAll();
      toStart();
    },
  );

  const replayTutorials = async () => {
    await resetTutorials();
    flash(t('prof.tutorialsDone'));
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.screenTitle}>{t('prof.title')}</Text>

        <FadeIn>
          <LinearGradient colors={['#5B9BFF', colors.primary, '#1747D1']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.hero}>
            <View style={styles.heroGlow} />
            <View style={styles.heroMark}><BrainMark size={120} color="rgba(255,255,255,0.12)" /></View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={styles.avatarRing}>
                <Image source={img.homeAvatar} style={styles.avatar} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Pressable onPress={() => setEditing(firstName(user) ? user?.name ?? '' : '')} hitSlop={8} style={styles.nameRow} accessibilityRole="button" accessibilityLabel={t('prof.editName')}>
                  <Text style={styles.name} numberOfLines={1}>{name}</Text>
                  <View style={styles.pencil}><Ionicons name="pencil" size={12} color="#fff" /></View>
                </Pressable>
                <View style={styles.badge}>
                  <Ionicons name={isGuest ? 'person-outline' : 'shield-checkmark'} size={12} color="#fff" />
                  <Text style={styles.badgeText}> {isGuest ? t('prof.guest') : provider}</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </FadeIn>

        <FadeIn delay={70}>
          <Text style={styles.sectionTitle}>{t('prof.progress')}</Text>
          <View style={styles.statRow}>
            {[
              { icon: 'flame' as IconName, tint: '#FF7A1A', soft: '#FFF1E6', v: streak, l: t('prof.streak'), go: () => navigation.navigate('Streak') },
              { icon: 'game-controller' as IconName, tint: colors.purple, soft: '#F1ECFE', v: plays, l: t('prof.games'), go: () => navigation.navigate('Test') },
              { icon: 'trophy' as IconName, tint: '#F5A400', soft: '#FFF7DB', v: best.toLocaleString('en-IN'), l: t('prof.best'), go: () => navigation.navigate('Insights') },
            ].map((s) => (
              <Pressable key={s.l} onPress={s.go} style={({ pressed }) => [styles.stat, pressed && { transform: [{ scale: 0.97 }] }]} accessibilityRole="button">
                <View style={[styles.statIcon, { backgroundColor: s.soft }]}>
                  <Ionicons name={s.icon} size={18} color={s.tint} />
                </View>
                <Text style={styles.statNum}>{s.v}</Text>
                <Text style={styles.statLabel} numberOfLines={1}>{s.l}</Text>
              </Pressable>
            ))}
          </View>
        </FadeIn>

        <FadeIn delay={140}>
          <Section title={t('prof.account')}>
            <Row icon="call-outline" tint={colors.primary} soft={colors.primarySoft} label={t('prof.phone')} value={phone} />
            <Row icon="shield-checkmark-outline" tint={colors.success} soft={colors.successSoft} label={t('prof.signedIn')} value={provider} />
            <Row icon="clipboard-outline" tint={colors.purple} soft="#F1ECFE" label={t('prof.tests')} value={String(memoryResults.length + speechResults.length)} last />
          </Section>
        </FadeIn>

        <FadeIn delay={200}>
          <Section title={t('prof.prefs')}>
            <View style={{ padding: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <View style={[styles.rowIcon, { backgroundColor: '#EAF3FF' }]}>
                  <Ionicons name="language-outline" size={18} color="#2D7FF9" />
                </View>
                <Text style={[styles.rowLabel, { marginLeft: 12 }]}>{t('prof.language')}</Text>
              </View>
              <View style={styles.segment}>
                {LANGS.map((l) => {
                  const on = l.key === lang;
                  return (
                    <Pressable key={l.key} onPress={() => setLang(l.key)} style={[styles.segBtn, on && styles.segOn]} accessibilityState={{ selected: on }} accessibilityRole="button">
                      <Text style={[styles.segText, on && { color: '#fff' }]}>{l.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View style={styles.rowDividerTop} />
            <View style={[styles.row, styles.rowDivider]}>
              <View style={[styles.rowIcon, { backgroundColor: '#E8F0FF' }]}>
                <Ionicons name="leaf-outline" size={18} color={colors.cta} />
              </View>
              <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
                <Text style={styles.rowLabel}>{t('set.relaxed')}</Text>
                <Text style={styles.rowSub}>{t('set.relaxedSub')}</Text>
              </View>
              <Switch
                value={relaxed}
                onValueChange={toggleRelaxed}
                trackColor={{ false: '#D0D5DD', true: colors.cta }}
                thumbColor="#fff"
                accessibilityLabel={t('set.relaxed')}
              />
            </View>
            {aiConfigured && (
              <View style={[styles.row, styles.rowDivider]}>
                <View style={[styles.rowIcon, { backgroundColor: colors.purpleSoft }]}>
                  <Ionicons name="sparkles-outline" size={18} color={colors.purple} />
                </View>
                <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
                  <Text style={styles.rowLabel}>{t('ai.setting')}</Text>
                  <Text style={styles.rowSub}>{t('ai.settingSub')}</Text>
                </View>
                <Switch
                  value={ai}
                  onValueChange={toggleAi}
                  trackColor={{ false: '#D0D5DD', true: colors.purple }}
                  thumbColor="#fff"
                  accessibilityLabel={t('ai.setting')}
                />
              </View>
            )}
            <Row icon="school-outline" tint="#0E9C84" soft="#DDF6F0" label={t('prof.tutorials')} sub={t('prof.tutorialsSub')} onPress={replayTutorials} last />
          </Section>
        </FadeIn>

        <FadeIn delay={260}>
          <Section title={t('prof.data')}>
            <Row icon="refresh-outline" tint={colors.danger} soft={colors.dangerSoft} label={t('prof.reset')} sub={t('prof.resetSub')} onPress={reset} danger last={isGuest} />
            {!isGuest && (
              <Row
                icon="log-out-outline"
                tint={colors.textSecondary}
                soft="#F2F4F7"
                label={t('prof.signOut')}
                onPress={() => ask({ title: t('prof.signOut'), message: 'Your results stay on this device.', confirmText: t('prof.signOut'), cancelText: t('prof.cancel'), destructive: true }, () => { signOut(); toStart(); })}
                last
              />
            )}
          </Section>
        </FadeIn>

        <Text style={styles.version}>{t('prof.version', { v: VERSION })}</Text>
      </ScrollView>

      <Modal visible={editing !== null} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalWrap}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditing(null)} />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('name.title')}</Text>
            <TextInput
              value={editing ?? ''}
              onChangeText={setEditing}
              placeholder={t('name.ph')}
              placeholderTextColor="#6E7891"
              autoFocus
              autoCapitalize="words"
              maxLength={24}
              returnKeyType="done"
              onSubmitEditing={saveName}
              style={styles.modalInput}
            />
            <Button title={t('prof.save')} disabled={!editing?.trim()} onPress={saveName} style={{ marginTop: 16 }} />
            <Pressable onPress={() => setEditing(null)} hitSlop={8} style={{ alignSelf: 'center', marginTop: 12 }}>
              <Text style={{ color: colors.textSecondary, fontSize: 15, fontWeight: '600' }}>{t('prof.cancel')}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {notice && (
        <View pointerEvents="none" style={styles.toast}>
          <Ionicons name="checkmark-circle" size={18} color="#fff" />
          <Text style={styles.toastText}>{notice}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  screenTitle: { ...type.h1, marginTop: 8, marginBottom: 14 },
  hero: { borderRadius: radius.xl, padding: 18, overflow: 'hidden' },
  heroGlow: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.1)', top: -90, right: -70 },
  heroMark: { position: 'absolute', right: -14, bottom: -18 },
  avatarRing: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  nameRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%' },
  name: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.3, flexShrink: 1 },
  pencil: { width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  modalWrap: { flex: 1, backgroundColor: 'rgba(16,24,40,0.45)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#fff', borderRadius: 24, padding: 20 },
  modalTitle: { fontSize: 19, fontWeight: '800', color: colors.text },
  modalInput: { marginTop: 16, height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: colors.cta, paddingHorizontal: 16, fontSize: 17, fontWeight: '600', color: colors.text },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, marginTop: 6 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.muted, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: 22, marginBottom: 10, marginLeft: 4 },
  statRow: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: '#fff', borderRadius: radius.lg, padding: 12, borderWidth: 1, borderColor: colors.border, ...shadow },
  statIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statNum: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 8 },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  card: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', ...shadow },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowDividerTop: { height: 1, backgroundColor: colors.border },
  rowIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  rowSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  rowValue: { fontSize: 14, color: colors.textSecondary, fontWeight: '500' },
  segment: { flexDirection: 'row', backgroundColor: '#F2F4F7', borderRadius: radius.md, padding: 4, gap: 4 },
  segBtn: { flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.primary, ...shadow },
  segText: { fontSize: 15, fontWeight: '600', color: colors.text },
  version: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 24 },
  toast: { position: 'absolute', bottom: 18, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: '#101828', borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 10 },
  toastText: { color: '#fff', fontSize: 14, fontWeight: '600', marginLeft: 8 },
});
