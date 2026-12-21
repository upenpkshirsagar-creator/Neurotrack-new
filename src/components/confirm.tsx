import React, { createContext, useCallback, useContext, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, type } from '../theme';

export type ConfirmOptions = { title: string; message?: string; confirmText?: string; cancelText?: string; destructive?: boolean };
type Ask = (opts: ConfirmOptions, onConfirm: () => void, onCancel?: () => void) => void;

const Ctx = createContext<Ask>(() => {});

/** In-app confirm dialog (works the same on web, Android and iOS). */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [req, setReq] = useState<{ opts: ConfirmOptions; onConfirm: () => void; onCancel?: () => void } | null>(null);
  const ask = useCallback<Ask>((opts, onConfirm, onCancel) => setReq({ opts, onConfirm, onCancel }), []);
  const close = () => { const fn = req?.onCancel; setReq(null); fn?.(); };
  return (
    <Ctx.Provider value={ask}>
      {children}
      <Modal transparent visible={!!req} animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={type.h3}>{req?.opts.title}</Text>
            <Text style={[type.body, { marginTop: 8 }]}>{req?.opts.message}</Text>
            <View style={styles.row}>
              <Pressable style={[styles.btn, { backgroundColor: colors.bg }]} onPress={close}>
                <Text style={{ fontWeight: '600', color: colors.text }}>{req?.opts.cancelText ?? 'Cancel'}</Text>
              </Pressable>
              <Pressable
                style={[styles.btn, { backgroundColor: req?.opts.destructive ? colors.danger : colors.cta }]}
                onPress={() => { const fn = req?.onConfirm; setReq(null); fn?.(); }}
              >
                <Text style={{ fontWeight: '600', color: '#fff' }}>{req?.opts.confirmText ?? 'OK'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Ctx.Provider>
  );
}

export const useConfirm = () => useContext(Ctx);

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(16,24,40,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: { width: '100%', maxWidth: 360, backgroundColor: '#fff', borderRadius: radius.xl, padding: 20 },
  row: { flexDirection: 'row', gap: 10, marginTop: 20 },
  btn: { flex: 1, height: 46, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
