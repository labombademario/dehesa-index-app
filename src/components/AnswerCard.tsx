// Respuesta directa encima de los resultados: la misma información que la tarjeta del buscador de la web (cifra, fecha, fuente y cita).
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../lib/store';
import { Card, Note } from './ui';
import { SourceCite } from './SourceCite';
import { C } from '../lib/theme';
import { tx } from '../lib/tx';
import { openSafe } from '../lib/openLink';
import { answerRoute } from '../lib/answerRoute';
import { num } from '../lib/answerNum';
import type { Answer, AnswerCard as CardData } from '../lib/answers';

export function AnswerView({ a }: { a: Answer }) {
  const { data, user } = useApp();
  const L = user.lang;
  const T = (es: string, en: string, fr: string, it: string) => tx(L, { es, en, fr, it });
  const ids = new Set(data.prices.map(p => p.id));
  const go = (href?: string, id?: string) => {
    if (id && ids.has(id)) { router.push({ pathname: '/serie/[id]', params: { id } }); return; }   // el mismo precio que la app ya tiene
    const r = answerRoute(href, ids);
    if (!r) return;
    if ('web' in r) openSafe(r.web);
    else router.push(r.app as never);
  };
  const small = { fontSize: 13, color: C.textMuted, lineHeight: 18 };
  const head = { fontSize: 14, color: C.text, fontWeight: '600' as const };
  const big = { fontSize: 24, color: C.text, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] };
  const date = T('Dato del', 'As of', 'Donnée du', 'Dato del');
  const src = T('Fuente', 'Source', 'Source', 'Fonte');
  const tail = (c: CardData) => [c.dateTxt ? date + ' ' + c.dateTxt : '', c.source || c.src ? src + ': ' + (c.source || c.src) : ''].filter(Boolean).join(' · ');
  const chg = (v: number) => (v > 0.0001 ? '+' : v < -0.0001 ? '−' : '') + num(Math.abs(v), L, 1) + ' %';
  const color = (v: number) => (v > 0 ? C.positive : v < 0 ? C.negative : C.textMuted);

  const body = (c: CardData) => {
    if (c.localRange) return <>
      <Text style={big}>{c.loTxt} — {c.hiTxt}<Text style={small}> /{c.unitTxt}</Text></Text>
      <Text style={small}>{c.n} {T('mercados', 'markets', 'marchés', 'mercati')} · {c.dateTxt}</Text>
      <Text style={small}>{c.spec} · {src}: {c.source}</Text></>;
    if (c.kv) return <>
      <Text style={head}>{c.title}</Text>
      {c.big ? <Text style={[big, c.side ? { color: c.side === 'up' ? C.positive : C.negative } : null]}>{c.big}<Text style={small}> {c.bigUnit}</Text></Text> : null}
      {(c.lines || []).map((x, i) => <Text key={i} style={small}>{x}</Text>)}
      <Text style={small}>{tail(c)}</Text></>;
    if (c.trade) return <><Text style={head}>{c.label}</Text><Text style={big}>{c.valueTxt}</Text><Text style={small}>{tail(c)}</Text></>;
    if (c.premium) return <>
      <Text style={head}>{c.name}</Text>
      <Text style={big}>{c.pctTxt}<Text style={small}> {T('sobre el convencional', 'over conventional', 'par rapport au conventionnel', 'sul convenzionale')} ({c.diffTxt})</Text></Text>
      <Text style={small}>{T('Ecológico', 'Organic', 'Bio', 'Biologico')} {c.orgTxt} ({c.nOrg}) · {T('convencional', 'conventional', 'conventionnel', 'convenzionale')} {c.convTxt} ({c.nConv})</Text>
      <Text style={small}>{tail(c)}</Text></>;
    if (c.cost) return <>
      <Text style={head}>{c.name} · {c.year}</Text>
      <Text style={big}>{c.totalTxt}<Text style={small}> {c.unitTxt}</Text></Text>
      <Text style={small}>{T('Coste total publicado', 'Total published cost', 'Coût total publié', 'Costo totale pubblicato')} · {T('imputado', 'imputed', 'imputé', 'figurativo')}: {c.imputedTxt}{c.yieldTxt ? ' · ' + c.yieldTxt : ''}</Text>
      <Text style={small}>{src}: {c.source}</Text></>;
    return <>
      <Text style={head}>{c.regionName}{c.directional ? ' · ' + T('orientativo', 'indicative', 'indicatif', 'indicativo') : ''}</Text>
      {c.ident ? <Text style={small}>{c.ident}</Text> : null}
      <Text style={big}>{c.valueTxt}</Text>
      {c.changePct != null ? <Text style={small}><Text style={{ color: color(c.changePct) }}>{chg(c.changePct)}</Text> {T('frente al dato anterior', 'vs previous', 'par rapport au précédent', 'rispetto al precedente')}</Text> : null}
      {a.y12 ? <Text style={small}>{c.y12Known && c.y12 != null ? <><Text style={{ color: color(c.y12) }}>{chg(c.y12)}</Text> {T('en 12 meses', 'over 12 months', 'sur 12 mois', 'in 12 mesi')}</> : T('Sin dato de hace 12 meses', 'No figure from 12 months ago', 'Pas de donnée d’il y a 12 mois', 'Nessun dato di 12 mesi fa')}</Text> : null}
      <Text style={small}>{tail(c)}</Text></>;
  };

  const seen = new Set<string>();
  const cites = [...(a.cards || []), ...(a.cites || [])].filter(c => {
    const k = (c.sid || '') + '|' + (c.period || c.date || c.year || '');
    if (!c.sid || seen.has(k)) return false;
    seen.add(k); return true;
  });

  return (
    <View style={{ marginTop: 12 }} accessibilityLiveRegion="polite">
      {a.heading ? <Text style={{ fontSize: 17, fontWeight: '700', color: C.text, marginBottom: 6 }} accessibilityRole="header">{a.heading}</Text> : null}
      {(a.cards || []).map((c, i) => (
        <Card key={i} style={{ marginBottom: 8 }}>
          <Pressable onPress={() => go(c.href, c.id)} disabled={!c.href} accessibilityRole={c.href ? 'button' : undefined} style={{ paddingVertical: 12, paddingHorizontal: 14, gap: 2 }}>{body(c)}</Pressable>
        </Card>))}
      {(a.notes || []).map((n, i) => <Note key={i}>{n}</Note>)}
      {cites.map((c, i) => <SourceCite key={i} sourceId={c.sid} period={String(c.period || c.date || c.year || '')} />)}
      {a.link ? <Pressable onPress={() => go(a.link!.href)} accessibilityRole="link" style={{ paddingVertical: 10 }}><Text style={{ color: C.accent, fontWeight: '600' }}>{a.link.label} →</Text></Pressable> : null}
    </View>
  );
}
