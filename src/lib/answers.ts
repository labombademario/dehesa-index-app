// Respuesta directa del buscador: el motor de la web con los datos de dehesaindex.com (en memoria; sin red no hay respuesta).
import { dataPath, parseJson } from './safe';
import type { Lang } from './types';

export interface AnswerCard {
  id?: string; href?: string; sid?: string; source?: string; src?: string; dateTxt?: string; date?: string; period?: string | number; year?: number;
  localRange?: boolean; loTxt?: string; hiTxt?: string; unitTxt?: string; n?: number; spec?: string;
  kv?: boolean; title?: string; big?: string; bigUnit?: string; side?: 'up' | 'down' | 'dn'; lines?: string[];
  trade?: boolean; label?: string; valueTxt?: string;
  premium?: boolean; name?: string; pctTxt?: string; diffTxt?: string; orgTxt?: string; nOrg?: number; convTxt?: string; nConv?: number;
  cost?: boolean; totalTxt?: string; imputedTxt?: string; yieldTxt?: string | null;
  regionName?: string; directional?: boolean; ident?: string; changePct?: number | null; y12?: number; y12Known?: boolean;
}
export interface Answer {
  kind: string; heading?: string; cards?: AnswerCard[]; notes?: string[]; y12?: boolean;
  link?: { href: string; label: string } | null;
  cites?: AnswerCard[];
  intent?: { kind?: string; q?: string; follow?: string };
}

const mem: Record<string, { at: number; body: Promise<any> }> = {};
const TTL = 30 * 60e3;
function json(path: string): Promise<any> {
  const safe = dataPath(path);
  if (!safe) return Promise.reject(new Error('ruta no válida: ' + path));
  const hit = mem[safe];
  if (hit && Date.now() - hit.at < TTL) return hit.body;
  const body = (async () => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await fetch('https://dehesaindex.com/data/' + safe, { signal: ctrl.signal, headers: { 'Cache-Control': 'no-cache' } });
      if (!r.ok) throw new Error(safe + ': HTTP ' + r.status);
      return parseJson(await r.text());
    } finally { clearTimeout(t); }
  })();
  mem[safe] = { at: Date.now(), body };
  body.catch(() => { delete mem[safe]; });
  return body;
}

// previsión de un pueblo de España: la da el Worker de la web, igual que en dehesaindex.com
async function town(id: string | number): Promise<any> {
  const n = String(id);
  if (!/^\d+$/.test(n)) throw new Error('pueblo no válido: ' + n);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch('https://dehesaindex.com/api/tiempo?id=' + n, { signal: ctrl.signal });
    if (!r.ok) throw new Error('tiempo ' + r.status);
    return parseJson(await r.text());
  } finally { clearTimeout(t); }
}

let prev: { query: string } | null = null;   // para «¿y en Aragón?»

export async function ask(query: string, lang: Lang): Promise<Answer | null> {
  if (query.trim().length < 3) return null;
  // se carga al usar el buscador por primera vez, no al abrir la app
  const engine = require('../engine/engine.js');
  try {
    const idx = await json('search-index.json');
    await engine.loadLabels(lang);
    const env = { products: engine.answers.productsFrom(idx.entries), tokScore: engine.tokScore, href: (u: string) => u, provider: { json }, town, prev };
    const a: Answer | null = await engine.answers.answer(query, lang, env);
    if (a) prev = { query: a.intent?.follow || a.intent?.q || query };
    return a;
  } catch { return null; }
}
