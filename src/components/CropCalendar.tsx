// Siembra y cosecha en España, plegado: vista simple («ahora» y barras por mes) y, al pedirlo, el reparto completo.
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card } from './ui';
import { C } from '../lib/theme';
import { webJson } from '../lib/fv';
import { openSafe } from '../lib/openLink';
import { num } from '../lib/format';
import { CAL, cropsFor, mainMonths, runs, type CalDoc, type Months } from '../lib/cropCal';
import { tx } from '../lib/tx';
import { useApp } from '../lib/store';

const BLUE = '#2F5F8F', BROWN = '#8A3B1C';   // los mismos de la web, con texto blanco encima
const LOC = { es: 'es-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT' } as const;
const INITIALS = { es: 'EFMAMJJASOND', en: 'JFMAMJJASOND', fr: 'JFMAMJJASOND', it: 'GFMAMGLASOND' };
const MONTH12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const T = {
  title: { es: 'Siembra y cosecha · España', en: 'Sowing and harvest · Spain', fr: 'Semis et récolte · Espagne', it: 'Semina e raccolta · Spagna' },
  line: { es: 'En qué meses se hace cada labor (MAPA).', en: 'Which months each task happens (MAPA).', fr: 'Les mois de chaque travail (MAPA).', it: 'In quali mesi si fa ogni lavoro (MAPA).' },
  s: { es: 'siembra', en: 'sowing', fr: 'semis', it: 'semina' },
  h: { es: 'cosecha', en: 'harvest', fr: 'récolte', it: 'raccolta' },
  f: { es: 'Floración', en: 'Flowering', fr: 'Floraison', it: 'Fioritura' },
  S: { es: 'Se siembra', en: 'Sowing', fr: 'On sème', it: 'Si semina' },
  H: { es: 'Se cosecha', en: 'Harvest', fr: 'On récolte', it: 'Si raccoglie' },
  now: { es: 'Ahora, en', en: 'Now, in', fr: 'En ce moment, en', it: 'Ora, a' },
  none: { es: 'No es mes principal de siembra ni de cosecha.', en: 'Not a main month for sowing or harvest.', fr: 'Ce n’est pas un mois principal de semis ni de récolte.', it: 'Non è un mese principale di semina né di raccolta.' },
  how: { es: 'Meses principales de cada labor.', en: 'Main months for each task.', fr: 'Mois principaux de chaque travail.', it: 'Mesi principali di ogni lavoro.' },
  more: { es: 'Ver el reparto completo (%)', en: 'See the full breakdown (%)', fr: 'Voir la répartition complète (%)', it: 'Vedi la ripartizione completa (%)' },
  less: { es: 'Ocultar el reparto', en: 'Hide the breakdown', fr: 'Masquer la répartition', it: 'Nascondi la ripartizione' },
  src: { es: 'Fuente: MAPA, campaña', en: 'Source: MAPA, season', fr: 'Source : MAPA, campagne', it: 'Fonte: MAPA, campagna' },
};

export function CropCalendar({ product }: { product: string }) {
  const { user } = useApp();
  const L = user.lang;
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(false);
  const [doc, setDoc] = useState<CalDoc | null>(null);
  useEffect(() => {
    let alive = true;
    if (CAL[product]) webJson('data/es-crop-calendar.json', 24 * 3600e3).then((d: CalDoc | null) => { if (alive && d?.crops) setDoc(d); }).catch(() => {});
    return () => { alive = false; };
  }, [product]);
  const list = cropsFor(doc, product);
  if (!doc || !list.length) return null;
  const cur = new Date().getMonth() + 1;
  const monthName = new Intl.DateTimeFormat(LOC[L], { month: 'long' }).format(new Date(2000, cur - 1, 1));
  const now = (k: 's' | 'h') => list.filter(c => mainMonths(c.places.ES[k])[cur]).map(c => c.name);
  const nowS = now('s'), nowH = now('h');
  const chip = (k: 's' | 'h', names: string[]) => names.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
    <Text style={{ backgroundColor: k === 's' ? BLUE : BROWN, color: '#fff', fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' }}>{tx(L, k === 's' ? T.S : T.H)}</Text>
    {list.length > 1 ? <Text style={{ fontSize: 13, color: C.text, flexShrink: 1 }}>{names.join(', ')}</Text> : null}
  </View> : null;
  const bar = (k: 's' | 'h', m?: Months) => runs(mainMonths(m)).map(([a, b]) => (
    <View key={k + a} accessible accessibilityLabel={`${tx(L, T[k])} ${a}-${b}`} style={{ position: 'absolute', top: 0, bottom: 0, left: `${(a - 1) / 12 * 100}%`, width: `${(b - a + 1) / 12 * 100}%`, borderRadius: 6, backgroundColor: k === 's' ? BLUE : BROWN, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {b > a ? <Text numberOfLines={1} style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{tx(L, T[k])}</Text> : null}
    </View>
  ));
  const initials = <View style={{ flexDirection: 'row' }}>{MONTH12.map(n => <Text key={n} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: n === cur ? C.text : C.textMuted, fontWeight: n === cur ? '800' : '400' }}>{INITIALS[L][n - 1]}</Text>)}</View>;
  return (
    <Card style={{ padding: 14, gap: 8 }}>
      <Pressable onPress={() => setOpen(o => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>{(open ? '▾ ' : '▸ ') + tx(L, T.title)}</Text>
        <Text style={{ fontSize: 12, color: C.textMuted }}>{tx(L, T.line)}</Text>
      </Pressable>
      {open ? <>
        <Text style={{ fontSize: 14, fontWeight: '700', color: C.text }}>{tx(L, T.now)} {monthName}:</Text>
        {nowS.length || nowH.length ? <>{chip('s', nowS)}{chip('h', nowH)}</> : <Text style={{ fontSize: 13, color: C.text }}>{tx(L, T.none)}</Text>}
        {initials}
        {list.map(c => {
          // si siembra y cosecha coinciden en algún mes, van en dos filas
          const s = mainMonths(c.places.ES.s), h = mainMonths(c.places.ES.h), two = MONTH12.some(n => s[n] && h[n]);
          return <View key={c.id} style={{ gap: 3 }}>
            {list.length > 1 ? <Text style={{ fontSize: 13, fontWeight: '700', color: C.text }}>{c.name}</Text> : null}
            <View style={{ height: 22, borderRadius: 6, backgroundColor: C.surfaceAlt }}>{bar('s', c.places.ES.s)}{two ? null : bar('h', c.places.ES.h)}</View>
            {two ? <View style={{ height: 22, borderRadius: 6, backgroundColor: C.surfaceAlt }}>{bar('h', c.places.ES.h)}</View> : null}
          </View>;
        })}
        <Text style={{ fontSize: 12, color: C.textMuted }}>{tx(L, T.how)}</Text>
        <Pressable onPress={() => setDetail(d => !d)} accessibilityRole="button" accessibilityState={{ expanded: detail }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: C.accent }}>{tx(L, detail ? T.less : T.more)}</Text>
        </Pressable>
        {detail ? list.map(c => <View key={c.id} style={{ gap: 2 }}>
          {list.length > 1 ? <Text style={{ fontSize: 13, fontWeight: '700', color: C.text }}>{c.name}</Text> : null}
          {(['s', 'f', 'h'] as const).filter(k => c.places.ES[k]).map(k => <View key={k}>
            <Text style={{ fontSize: 11.5, color: C.textMuted }}>{k === 'f' ? tx(L, T.f) : tx(L, T[k === 's' ? 'S' : 'H'])}</Text>
            <View style={{ flexDirection: 'row' }} accessible accessibilityLabel={MONTH12.filter(n => c.places.ES[k]![n]).map(n => `${n}: ${num(c.places.ES[k]![n], L, 0)} %`).join(', ')}>
              {MONTH12.map(n => { const v = c.places.ES[k]![n] || 0; return <Text key={n} style={{ flex: 1, textAlign: 'center', fontSize: 10.5, color: C.text, backgroundColor: v ? C.accentSoft : C.surfaceAlt, borderWidth: 0.5, borderColor: C.border }}>{v ? Math.round(v) : ' '}</Text>; })}
            </View>
          </View>)}
        </View>) : null}
        <Pressable onPress={() => openSafe(doc.url)} accessibilityRole="link"><Text style={{ fontSize: 12, color: C.textMuted, textDecorationLine: 'underline' }}>{tx(L, T.src)} {doc.campaign}</Text></Pressable>
      </> : null}
    </Card>
  );
}
