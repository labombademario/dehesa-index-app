import type { Lang } from './types';
export function num(v: number, lang: Lang, d: number): string {
  try { return v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d }); } catch { return v.toFixed(d); }
}
