import React, { useEffect, useMemo, useState } from 'react';
import { Text, TextInput } from 'react-native';
import { Stack, router } from 'expo-router';
import { useApp, staleSuffix } from '../lib/store';
import { Screen, Card, Row, SectionTitle, Note, s } from '../components/ui';
import { C } from '../lib/theme';
import { norm } from '../lib/logic';
import { tx } from '../lib/tx';
import { loadSearchIndex, loadCatalog, type SearchRow } from '../lib/api';
import { openSafe } from '../lib/openLink';
import { ask, type Answer } from '../lib/answers';
import { AnswerView } from '../components/AnswerCard';
import { EXAMPLES } from '../lib/askExamples';

export default function Buscar() {
  const { data, user, t } = useApp();
  const L = user.lang, li = ['es', 'en', 'fr', 'it'].indexOf(L);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState<SearchRow[] | null>(null);
  const [opening, setOpening] = useState(false);
  useEffect(() => { loadSearchIndex(L).then(setIdx); }, [L]);
  // la búsqueda espera a que termines de teclear (180 ms) y el texto de cada fila se normaliza una sola vez, no en cada letra
  const [dq, setDq] = useState('');
  useEffect(() => { const id = setTimeout(() => setDq(q), 180); return () => clearTimeout(id); }, [q]);
  const k = norm(dq.trim());
  // respuesta directa: espera algo más que la lista, porque lee ficheros de la web
  const [ans, setAns] = useState<{ q: string; a: Answer | null } | null>(null);
  useEffect(() => {
    let on = true;
    const id = setTimeout(() => { ask(q.trim(), L).then(a => { if (on) setAns({ q: q.trim(), a }); }); }, 450);
    return () => { on = false; clearTimeout(id); };
  }, [q, L]);
  const answer = ans && ans.q === q.trim() ? ans.a : null;
  const asking = q.trim().length >= 3 && ans?.q !== q.trim();
  const cname = (code: string) => {
    const c = data.countries.find(x => x.code === code);
    if (c) return c.name[L];
    try { const n = new (Intl as any).DisplayNames([L], { type: 'region' }).of(code === 'EL' ? 'GR' : code); if (n) return n; } catch { /* */ }
    return code;
  };
  const hays = useMemo(() => {
    if (!idx) return null;
    const cn: Record<string, string> = {};
    return idx.map(r => norm(r[2] + ' ' + r[4] + ' ' + (cn[r[0]] ??= norm(cname(r[0])))));
  }, [idx, L, data.countries]); // eslint-disable-line react-hooks/exhaustive-deps
  const res = useMemo(() => {
    if (k.length < 2) return null;
    const has = (s: string) => norm(s).includes(k);
    const prices = data.prices.filter(p => has(p.name[L]) || has(p.place[L]) || has(p.name.en)).slice(0, 6);
    const countries = data.countries.filter(c => has(c.name[L]) || has(c.name.en) || norm(c.code) === k).slice(0, 6);
    const sections = data.sections.filter(x => has(x.name[L])).slice(0, 4);
    const news = data.news.filter(n => has(n.title)).slice(0, 4);
    const series: { row: SearchRow; label: string }[] = [];
    if (idx && hays) {
      const words = k.split(/\s+/).filter(Boolean);
      for (let i = 0; i < idx.length; i++) {
        const hay = hays[i];
        if (words.every(w => hay.includes(w))) { const r = idx[i]; series.push({ row: r, label: r[4] || r[2] }); if (series.length >= 40) break; }
      }
    }
    return { prices, countries, sections, news, series };
  }, [k, idx, hays, data, L]);
  const total = res ? res.prices.length + res.countries.length + res.sections.length + res.news.length + res.series.length : 0;
  const openSeries = async (cc: string, id: string) => {
    setOpening(true);
    await loadCatalog(cc);
    setOpening(false);
    router.push({ pathname: '/indicador', params: { cc, id } });
  };
  return (
    <Screen>
      <Stack.Screen options={{ title: t('gsTitle') }} />
      <TextInput autoFocus value={q} onChangeText={setQ} placeholder={t('gsPlaceholder')} placeholderTextColor={C.textMuted} accessibilityLabel={t('gsTitle')} autoCorrect={false} returnKeyType="search"
        style={[s.input, { borderRadius: 28, paddingHorizontal: 16, backgroundColor: C.surfaceAlt, borderWidth: 0 }]} />
      {!res ? <Note>{t('gsHint')}</Note> : null}
      {!res ? <><SectionTitle>{tx(L, { es: 'Pregunta directamente', en: 'Ask directly', fr: 'Posez la question', it: 'Chiedi direttamente' })}</SectionTitle>
        <Card>{EXAMPLES[L].map((x, i) => <Row key={x} first={i === 0} title={x} right="›" onPress={() => setQ(x)} />)}</Card></> : null}
      {answer ? <AnswerView a={answer} /> : null}
      {opening ? <Note>{t('gsOpening')}</Note> : null}
      {res && !total && idx && !asking && !answer ? <Note>{t('gsNone')}</Note> : null}
      {res && res.prices.length ? <><SectionTitle>{t('gsPrices')}</SectionTitle>
        <Card>{res.prices.map((p, i) => <Row key={p.id} first={i === 0} title={p.name[L]} sub={p.place[L] + staleSuffix(p, L, t)} right="›" onPress={() => router.push(`/serie/${p.id}`)} />)}</Card></> : null}
      {res && res.countries.length ? <><SectionTitle>{t('gsCountries')}</SectionTitle>
        <Card>{res.countries.map((c, i) => <Row key={c.code} first={i === 0} title={c.name[L]} right="›" onPress={() => router.push(`/pais/${c.code}`)} />)}</Card></> : null}
      {res && res.sections.length ? <><SectionTitle>{t('gsSections')}</SectionTitle>
        <Card>{res.sections.map((x, i) => <Row key={x.id} first={i === 0} title={x.name[L]} right="›" onPress={() => router.push(`/seccion/${x.id}`)} />)}</Card></> : null}
      {res && res.news.length ? <><SectionTitle>{t('gsNews')}</SectionTitle>
        <Card>{res.news.map((n, i) => <Row key={n.id} first={i === 0} title={n.title} sub={n.source} onPress={() => openSafe(n.url)} />)}</Card></> : null}
      {res && (!idx || res.series.length) ? <>
        <SectionTitle>{t('gsSeries')}</SectionTitle>
        {!idx ? <Note>{t('gsIndexLoading')}</Note> : res.series.length ? <Card>{res.series.map((x, i) => <Row key={x.row[0] + x.row[1]} first={i === 0} title={x.label} sub={cname(x.row[0])} right="›" onPress={() => openSeries(x.row[0], x.row[1])} />)}</Card> : null}
      </> : null}
    </Screen>
  );
}
