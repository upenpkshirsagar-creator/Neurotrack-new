import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { en, hi, mr, Dict } from './strings';
import { extra } from './extra';

export type Lang = 'en' | 'hi' | 'mr';

export const DICTS: Record<Lang, Dict> = {
  en: { ...en, ...extra.en },
  hi: { ...hi, ...extra.hi },
  mr: { ...mr, ...extra.mr },
};

export const LANGS: { key: Lang; label: string; short: string }[] = [
  { key: 'en', label: 'English', short: 'EN' },
  { key: 'hi', label: 'हिन्दी', short: 'हि' },
  { key: 'mr', label: 'मराठी', short: 'म' },
];

const KEY = 'neurotrack:lang';

type Vars = Record<string, string | number>;
type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (key: string, vars?: Vars) => string; list: (key: string) => string[] };

const LangCtx = createContext<Ctx | null>(null);

function fill(str: string, vars?: Vars) {
  if (!vars) return str;
  return str.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined ? `{${k}}` : String(vars[k])));
}

export const fmt = (n: number) => n.toLocaleString('en-IN');

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v === 'en' || v === 'hi' || v === 'mr') setLangState(v); }).catch(() => {});
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(KEY, l).catch(() => {});
  }, []);

  const t = useCallback((key: string, vars?: Vars) => {
    let v = DICTS[lang][key];
    if (v == null) v = DICTS.en[key];
    if (v == null) return key;
    return fill(Array.isArray(v) ? v.join(', ') : v, vars);
  }, [lang]);

  const list = useCallback((key: string) => {
    let v = DICTS[lang][key];
    if (v == null) v = DICTS.en[key];
    return Array.isArray(v) ? v : [];
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t, list }), [lang, setLang, t, list]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useT() {
  const c = useContext(LangCtx);
  if (!c) throw new Error('useT must be used inside LangProvider');
  return c;
}
