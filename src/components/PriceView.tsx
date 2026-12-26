// Barra «dónde está hoy» y minigráfica de 12 meses bajo un precio (como en las fichas de la web).
import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Card } from './ui';
import { C, changeColor } from '../lib/theme';
import { numAuto, num, date } from '../lib/format';
import { priceView } from '../lib/priceView';
import { tx } from '../lib/tx';
import { useApp } from '../lib/store';

type Pts = [string, number][];
const VERDICT = {
  lowest: { es: 'En su punto más bajo', en: 'At its lowest point', fr: 'Au plus bas', it: 'Al punto più basso' },
  highest: { es: 'En su punto más alto', en: 'At its highest point', fr: 'Au plus haut', it: 'Al punto più alto' },
  low: { es: 'En el tercio bajo', en: 'In the bottom third', fr: 'Dans le tiers bas', it: 'Nel terzo basso' },
  mid: { es: 'A media altura', en: 'Mid-range', fr: 'À mi-hauteur', it: 'A metà' },
  high: { es: 'En el tercio alto', en: 'In the top third', fr: 'Dans le tiers haut', it: 'Nel terzo alto' },
};

export function PriceView({ points, load, width }: { points: Pts; load?: () => Promise<Pts | null>; width: number }) {
  const { user } = useApp();
  const L = user.lang;
  const [full, setFull] = useState<Pts | null>(null);
  useEffect(() => {
    let alive = true;
    setFull(null);
    load?.().then(r => { if (alive && r?.length) setFull(r); });
    return () => { alive = false; };
  }, [points]); // eslint-disable-line react-hooks/exhaustive-deps
  const { range: r, year: y } = priceView(full && full.length >= points.length ? full : points);
  if (!r && !y) return null;
  const month = (p: string) => date(p.slice(0, 7), L);
  const title = { fontSize: 13, fontWeight: '700', color: C.text } as const;
  const small = { fontSize: 11.5, color: C.textMuted, flexShrink: 1 } as const;
  const lo = r ? `${tx(L, { es: 'mín.', en: 'low', fr: 'min.', it: 'min.' })} ${numAuto(r.lo.v, L)} (${month(r.lo.p)})` : '';
  const hi = r ? `${tx(L, { es: 'máx.', en: 'high', fr: 'max.', it: 'max.' })} ${numAuto(r.hi.v, L)} (${month(r.hi.p)})` : '';
  const H = 36;
  const x = (t: number) => 3 + (t - y!.from) / (y!.to - y!.from || 1) * (width - 6);
  const yy = (v: number) => (y!.max === y!.min ? H / 2 : H - 3 - (v - y!.min) / (y!.max - y!.min) * (H - 6));
  const color = y?.change == null || y.change === 0 ? C.accent : changeColor(y.change);
  return (
    <Card style={{ padding: 14, gap: 6 }}>
      {r ? <View style={{ gap: 6 }} accessible accessibilityLabel={`${tx(L, VERDICT[r.verdict])}. ${lo}, ${hi}`}>
        <Text style={title}>{r.full
          ? tx(L, { es: 'Dónde está dentro de los últimos 5 años', en: 'Where it sits within the last 5 years', fr: 'Position sur les 5 dernières années', it: 'Posizione negli ultimi 5 anni' })
          : tx(L, { es: 'Dónde está desde', en: 'Where it sits since', fr: 'Position depuis', it: 'Posizione da' }) + ' ' + month(r.since)}</Text>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: C.surfaceAlt, marginHorizontal: 8, marginVertical: 5 }}>
          <View style={{ position: 'absolute', top: -4, left: `${r.pos}%`, marginLeft: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: C.accent, borderWidth: 3, borderColor: C.surface }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Text style={small}>{lo}</Text><Text style={[small, { textAlign: 'right' }]}>{hi}</Text>
        </View>
        <Text style={{ fontSize: 14, color: C.text }}>{tx(L, VERDICT[r.verdict])}</Text>
      </View> : null}
      {y ? <View style={{ gap: 4, marginTop: r ? 6 : 0 }}>
        <Text style={title}>{tx(L, { es: 'Últimos 12 meses', en: 'Last 12 months', fr: '12 derniers mois', it: 'Ultimi 12 mesi' })}</Text>
        <Svg width={width} height={H} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {y.segments.map((s, i) => <Path key={i} d={s.map((q, j) => `${j ? 'L' : 'M'}${x(q.t).toFixed(1)} ${yy(q.v).toFixed(1)}`).join(' ') + (s.length === 1 ? ' l0.1 0' : '')} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        </Svg>
        {y.change == null ? null : <Text style={{ fontSize: 13, fontWeight: '700', color }}>
          {(y.change > 0 ? '▲ ' : y.change < 0 ? '▼ ' : '') + num(Math.abs(y.change), L, 1) + ' % ' + tx(L, { es: 'frente a hace un año', en: 'vs a year earlier', fr: 'sur un an', it: 'rispetto a un anno prima' })}
        </Text>}
      </View> : null}
    </Card>
  );
}
