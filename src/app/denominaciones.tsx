// Denominaciones de origen (como la sección de la web, data/gi/<CC>.json): vinos, quesos, alimentos y bebidas espirituosas con nombre protegido en la UE según el registro
// eAmbrosia de la Comisión Europea. Solo lo que publica el registro: nombre, DOP/IGP, año de protección y enlace al texto legal.
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useApp } from '../lib/store';
import { Screen, Card, Note, Segmented } from '../components/ui';
import { Chips } from '../components/Chips';
import { C } from '../lib/theme';
import { webJson, countryName } from '../lib/fv';
import { norm } from '../lib/logic';
import { tx, fill, flag } from '../lib/tx';
import { CountrySelect } from '../components/CountryPicker';
import { openSafe } from '../lib/openLink';
import { param } from '../lib/safe';
import { GiZone, ZONE_TXT, type GiGeo } from '../components/GiZone';

type GI = { n: string[]; t: 'PDO' | 'PGI' | 'GI'; y?: number; f?: string; u?: string; d?: string; s?: string; g?: { n: string; a?: string; u?: string } };
type Kind = 'wine' | 'cheese' | 'food' | 'spirit';
type Docs = { wine: GI[]; cheese: GI[]; food: GI[]; spirit: GI[] };
type Pend = { c: string; n: string[]; t: 'PDO' | 'PGI' | 'GI'; st: string; a?: string; p?: string };
// cifras anuales del MAPA (solo España; data/gi/ES-mapa.json): se copian tal cual
const MAPA_L: Record<string, Record<string, string>> = {
  es: { ha: 'Superficie inscrita (ha)', hives: 'Colmenas inscritas', farmers: 'Agricultores inscritos', producers: 'Productores inscritos', farms: 'Explotaciones inscritas', mills: 'Industrias inscritas', dairies: 'Queserías', packers: 'Envasadoras', prot_t: 'Producto protegido (t)', prot_kg: 'Producto protegido (kg)', sold_kg: 'Comercializado (kg)', value_m: 'Valor económico (M€)' },
  en: { ha: 'Registered area (ha)', hives: 'Registered hives', farmers: 'Registered farmers', producers: 'Registered producers', farms: 'Registered farms', mills: 'Registered processors', dairies: 'Dairies', packers: 'Packers', prot_t: 'Protected product (t)', prot_kg: 'Protected product (kg)', sold_kg: 'Marketed (kg)', value_m: 'Economic value (M EUR)' },
};
const MAPA_ORDER = ['ha', 'hives', 'farmers', 'producers', 'farms', 'mills', 'dairies', 'packers', 'prot_t', 'prot_kg', 'sold_kg', 'value_m'];
const TYPE = { PDO: { es: 'DOP', en: 'PDO', fr: 'AOP', it: 'DOP' }, PGI: { es: 'IGP', en: 'PGI', fr: 'IGP', it: 'IGP' }, GI: { es: 'IG', en: 'GI', fr: 'IG', it: 'IG' } };

export default function Denominaciones() {
  const { user, t } = useApp();
  const L = user.lang;
  const [idx, setIdx] = useState<Record<string, { wine: number; cheese: number; food?: number; spirit?: number }> | null>(null);
  const tot = (x: { wine: number; cheese: number; food?: number; spirit?: number }) => x.wine + x.cheese + (x.food ?? 0) + (x.spirit ?? 0);
  const rp = useLocalSearchParams<{ c?: string }>();   // parámetros saneados: un valor raro (p. ej. desde dehesaindex://) cuenta como no encontrado
  const pc = param(rp.c, 'cc') || undefined;
  const [cc, setCc] = useState<string>(pc ? String(pc) : 'ES');
  const [doc, setDoc] = useState<Record<string, Docs | null>>({});
  const [mapa, setMapa] = useState<any>(null);
  const [pend, setPend] = useState<Pend[]>([]);
  const [pages, setPages] = useState<Record<string, Record<string, string>> | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [showPend, setShowPend] = useState(false);
  const [kind, setKind] = useState<Kind>('wine');
  const [ty, setTy] = useState<'all' | 'PDO' | 'PGI'>('all');
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const [idxDone, setIdxDone] = useState(false);
  const [geo, setGeo] = useState<Record<string, GiGeo | null>>({});   // zonas por país (no hay para FR: sus contornos van aparte en la web)
  const [zone, setZone] = useState<string | null>(null);
  useEffect(() => { webJson('data/gi/ES-mapa.json', 24 * 3600e3).catch(() => null).then((m: any) => setMapa(m?.items ? m : null)); webJson('data/gi/pending.json', 24 * 3600e3).catch(() => null).then((p: any) => setPend(Array.isArray(p?.items) ? p.items : [])); webJson('data/gi/pages.json', 24 * 3600e3).catch(() => null).then((p: any) => setPages(p?.c ?? null)); }, []);
  useEffect(() => { webJson('data/gi/index.json', 24 * 3600e3).catch(() => null).then((d: any) => { const c = d?.countries ?? null; setIdx(c); setIdxDone(true); if (c && !pc && user.market && c[user.market]) setCc(user.market); }); }, []);
  useEffect(() => { if (doc[cc] === undefined) webJson('data/gi/' + cc + '.json', 24 * 3600e3).catch(() => null).then((d: any) => setDoc(o => ({ ...o, [cc]: d ? { wine: d.wine ?? [], cheese: d.cheese ?? [], food: d.food ?? [], spirit: d.spirit ?? [] } : null }))); setAll(false); setZone(null); if (cc !== 'FR' && geo[cc] === undefined) webJson('data/gi/' + cc + '-geo.json', 24 * 3600e3).catch(() => null).then((g: any) => setGeo(o => ({ ...o, [cc]: g && g.areas ? g : null }))); }, [cc]);
  const ccs = useMemo(() => (idx ? Object.keys(idx).filter(k => tot(idx[k]) > 0).sort((a, b) => tot(idx[b]) - tot(idx[a])) : []), [idx]);
  const d = doc[cc];
  const items = useMemo(() => {
    if (!d) return [] as GI[]; const qq = norm(q);
    return d[kind].filter(g => (ty === 'all' || g.t === ty) && (!qq || norm(g.n.join(' ')).includes(qq))).sort((a, b) => a.n[0].localeCompare(b.n[0], L));
  }, [d, kind, ty, q, L]);
  const shown = all || q ? items : items.slice(0, 40);
  return (
    <Screen>
      <Stack.Screen options={{ title: tx(L, { es: 'Denominaciones de origen', en: 'Designations of origin', fr: 'Appellations d’origine', it: 'Denominazioni di origine' }) }} />
      <Text style={{ fontSize: 26, fontWeight: '700', color: C.text, fontFamily: 'serif' }} accessibilityRole="header">{tx(L, { es: 'Denominaciones de origen', en: 'Designations of origin', fr: 'Appellations d’origine', it: 'Denominazioni di origine' })}</Text>
      <Text style={{ fontSize: 14, color: C.textMuted, lineHeight: 20 }}>{tx(L, { es: 'Vinos, quesos, alimentos y bebidas espirituosas con nombre protegido en la UE (registrados y vigentes).', en: 'Wines, cheeses, foods and spirit drinks with a name protected in the EU (registered and in force).', fr: 'Vins, fromages, produits alimentaires et spiritueux au nom protégé dans l’UE (enregistrés et en vigueur).', it: 'Vini, formaggi, prodotti alimentari e bevande spiritose con nome protetto nell’UE (registrati e in vigore).' })}</Text>
      {!idx ? <Note>{idxDone ? t('noDataNow') : t('loading')}</Note> : <>
        <CountrySelect items={ccs.map(c => ({ value: c, label: countryName(c, L), flag: flag(c) }))} value={cc} onChange={setCc} />
        <Segmented options={[{ value: 'wine' as Kind, label: '🍷 ' + tx(L, { es: 'Vinos', en: 'Wines', fr: 'Vins', it: 'Vini' }) + (idx[cc] ? ' (' + idx[cc].wine + ')' : '') }, { value: 'cheese' as Kind, label: '🧀 ' + tx(L, { es: 'Quesos', en: 'Cheeses', fr: 'Fromages', it: 'Formaggi' }) + (idx[cc] ? ' (' + idx[cc].cheese + ')' : '') }, { value: 'food' as Kind, label: '🥖 ' + tx(L, { es: 'Alimentos', en: 'Foods', fr: 'Aliments', it: 'Alimenti' }) + (idx[cc] ? ' (' + (idx[cc].food ?? 0) + ')' : '') }, { value: 'spirit' as Kind, label: '🥃 ' + tx(L, { es: 'Espirituosas', en: 'Spirits', fr: 'Spiritueux', it: 'Spiritose' }) + (idx[cc] ? ' (' + (idx[cc].spirit ?? 0) + ')' : '') }]} value={kind} onChange={setKind} />
        <Segmented options={[{ value: 'all' as const, label: tx(L, { es: 'Todas', en: 'All', fr: 'Toutes', it: 'Tutte' }) }, { value: 'PDO' as const, label: tx(L, TYPE.PDO) }, { value: 'PGI' as const, label: tx(L, TYPE.PGI) }]} value={ty} onChange={setTy} />
        <TextInput value={q} onChangeText={setQ} placeholder={tx(L, { es: 'Buscar', en: 'Search', fr: 'Rechercher', it: 'Cerca' })} placeholderTextColor={C.textMuted} clearButtonMode="while-editing" autoCorrect={false}
          style={{ height: 42, borderRadius: 10, paddingHorizontal: 12, backgroundColor: C.surfaceAlt, color: C.text, fontSize: 15 }} />
        {d === undefined ? <Note>{t('loading')}</Note> : !items.length ? <Note>{tx(L, { es: 'Sin denominaciones registradas.', en: 'No registered designations.', fr: 'Aucune appellation enregistrée.', it: 'Nessuna denominazione registrata.' })}</Note> : <Card>
          {shown.map((g, i) => (
            <React.Fragment key={g.f ?? g.n[0]}>
            <Pressable disabled={!g.u} onPress={() => g.u && openSafe(g.u)} accessibilityRole={g.u ? 'link' : undefined}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.border }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>{g.n.join(' / ')}</Text>
                {g.y ? <Text style={{ fontSize: 12, color: C.textMuted }}>{fill(tx(L, { es: 'protegida desde {0}', en: 'protected since {0}', fr: 'protégée depuis {0}', it: 'protetta dal {0}' }), g.y)}</Text> : null}
                {g.g?.n ? <Text style={{ fontSize: 12, color: C.textMuted }}>{tx(L, { es: 'Grupo reconocido: ', en: 'Recognised group: ', fr: 'Groupe reconnu : ', it: 'Gruppo riconosciuto: ' }) + g.g.n}</Text> : null}
              </View>
              <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: g.t === 'PDO' ? C.accent : C.surfaceAlt }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: g.t === 'PDO' ? C.accentInk : C.text }}>{tx(L, TYPE[g.t] ?? TYPE.GI)}</Text>
              </View>
            </Pressable>
            {(g.s && pages?.[cc]) || (g.g?.u) || (g.f && mapa?.items?.[g.f]) ? <View style={{ paddingHorizontal: 16, paddingBottom: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
              {g.s && pages?.[cc] ? <Pressable onPress={() => openSafe('https://dehesaindex.com/' + (pages[cc][L === 'es' ? 'es' : 'en'] ?? pages[cc].en) + g.s + '/')} accessibilityRole="link"><Text style={{ color: C.accent, fontWeight: '600', fontSize: 13 }}>{tx(L, { es: 'Ficha completa en la web', en: 'Full page on the web', fr: 'Fiche complète sur le web', it: 'Scheda completa sul web' })}</Text></Pressable> : null}
              {g.g?.u ? <Pressable onPress={() => openSafe('https://' + g.g!.u)} accessibilityRole="link"><Text style={{ color: C.accent, fontWeight: '600', fontSize: 13 }}>{tx(L, { es: 'Web del grupo', en: 'Group website', fr: 'Site du groupe', it: 'Sito del gruppo' })}</Text></Pressable> : null}
              {g.f && mapa?.items?.[g.f] ? <Pressable onPress={() => setOpen(open === g.f ? null : g.f!)} accessibilityRole="button" accessibilityState={{ expanded: open === g.f }}><Text style={{ color: C.accent, fontWeight: '600', fontSize: 13 }}>{tx(L, { es: 'Cifras del sector (MAPA)', en: 'Sector figures (MAPA)', fr: 'Chiffres du secteur (MAPA)', it: 'Dati del settore (MAPA)' })}</Text></Pressable> : null}
            </View> : null}
            {g.f && open === g.f && mapa?.items?.[g.f] ? <View style={{ paddingHorizontal: 16, paddingBottom: 10, gap: 2 }}>
              <Text style={{ fontSize: 12, color: C.textMuted }}>{fill(tx(L, { es: 'Año {0}. Ministerio de Agricultura, Pesca y Alimentación.', en: 'Year {0}. Spain’s Ministry of Agriculture, Fisheries and Food.', fr: 'Année {0}. Ministère espagnol de l’Agriculture.', it: 'Anno {0}. Ministero spagnolo dell’Agricoltura.' }), mapa.year)}</Text>
              {MAPA_ORDER.filter(k => mapa.items[g.f!][k] != null).map(k => <Text key={k} style={{ fontSize: 13, color: C.text }}>{(MAPA_L[L === 'es' ? 'es' : 'en'][k]) + ': ' + Number(mapa.items[g.f!][k]).toLocaleString(L)}</Text>)}
            </View> : null}
            {g.f && geo[cc]?.areas[g.f] ? <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
              <Pressable onPress={() => setZone(zone === g.f ? null : g.f!)} accessibilityRole="button" accessibilityState={{ expanded: zone === g.f }}>
                <Text style={{ color: C.accent, fontWeight: '600', fontSize: 13 }}>{tx(L, zone === g.f ? ZONE_TXT.hide : ZONE_TXT.show)}</Text>
              </Pressable>
              {zone === g.f ? <GiZone geo={geo[cc]!} f={g.f} L={L} /> : null}
            </View> : null}
            </React.Fragment>
          ))}
          {!all && !q && items.length > 40 ? <Pressable onPress={() => setAll(true)} accessibilityRole="button" style={{ padding: 12, borderTopWidth: 1, borderTopColor: C.border }}>
            <Text style={{ color: C.accent, fontWeight: '600', textAlign: 'center' }}>{fill(tx(L, { es: 'Ver las {0}', en: 'Show all {0}', fr: 'Voir les {0}', it: 'Vedi tutte le {0}' }), items.length)}</Text>
          </Pressable> : null}
        </Card>}
        {pend.filter(x => x.c === cc).length ? <Card>
          <Pressable onPress={() => setShowPend(v => !v)} accessibilityRole="button" accessibilityState={{ expanded: showPend }} style={{ padding: 14 }}>
            <Text style={{ fontWeight: '700', color: C.text }}>{fill(tx(L, { es: 'Solicitudes en trámite ({0})', en: 'Applications in progress ({0})', fr: 'Demandes en cours ({0})', it: 'Domande in corso ({0})' }), pend.filter(x => x.c === cc).length)}</Text>
            <Text style={{ fontSize: 12, color: C.textMuted }}>{tx(L, { es: 'Aún no están protegidas: son solicitudes presentadas o publicadas para oposiciones.', en: 'Not protected yet: applications filed or published for opposition.', fr: 'Pas encore protégées : demandes déposées ou publiées pour opposition.', it: 'Non ancora protette: domande presentate o pubblicate per opposizione.' })}</Text>
          </Pressable>
          {showPend ? pend.filter(x => x.c === cc).slice(0, 40).map((x, i) => <View key={x.n.join('/') + i} style={{ paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.border }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: C.text }}>{x.n.join(' / ')}</Text>
            <Text style={{ fontSize: 12, color: C.textMuted }}>{tx(L, TYPE[x.t] ?? TYPE.GI) + ' · ' + (x.st === 'PUBLISHED' ? tx(L, { es: 'publicada para oposiciones', en: 'published for opposition', fr: 'publiée pour opposition', it: 'pubblicata per opposizione' }) : tx(L, { es: 'solicitada', en: 'applied', fr: 'demandée', it: 'presentata' })) + ' · ' + (x.p ?? x.a ?? '')}</Text>
          </View>) : null}
        </Card> : null}
        <Pressable onPress={() => openSafe('https://dehesaindex.com/data/gi/csv/' + cc + '.csv')} accessibilityRole="link"><Text style={{ color: C.accent, fontWeight: '600', fontSize: 13 }}>{tx(L, { es: 'Descargar la lista en CSV', en: 'Download the list as CSV', fr: 'Télécharger la liste en CSV', it: 'Scarica l’elenco in CSV' })}</Text></Pressable>
        <Text style={{ fontSize: 12, color: C.textMuted }}>{tx(L, { es: 'DOP: vínculo más estrecho con la zona (queso: todo el proceso; vino: toda la uva). IGP: vínculo más flexible (queso: al menos una fase; vino: al menos el 85 % de la uva). Toca una para abrir su texto legal.', en: 'PDO: closest link to the area (cheese: the whole process; wine: all the grapes). PGI: looser link (cheese: at least one stage; wine: at least 85% of the grapes). Tap one to open its legal text.', fr: 'AOP : lien le plus étroit avec la zone (fromage : tout le processus ; vin : tout le raisin). IGP : lien plus souple (fromage : au moins une étape ; vin : au moins 85 % du raisin). Touchez-en une pour ouvrir son texte légal.', it: 'DOP: legame più stretto con la zona (formaggio: tutto il processo; vino: tutta l’uva). IGP: legame più flessibile (formaggio: almeno una fase; vino: almeno l’85% dell’uva). Toccane una per aprire il testo legale.' })}</Text>
        <Text style={{ fontSize: 12, color: C.textMuted }}>{tx(L, { es: 'Fuente: © Unión Europea, eAmbrosia (registro de indicaciones geográficas de la UE), CC BY 4.0.', en: 'Source: © European Union, eAmbrosia (EU geographical indications register), CC BY 4.0.', fr: 'Source : © Union européenne, eAmbrosia (registre des indications géographiques de l’UE), CC BY 4.0.', it: 'Fonte: © Unione europea, eAmbrosia (registro delle indicazioni geografiche dell’UE), CC BY 4.0.' })}</Text>
      </>}
    </Screen>
  );
}
