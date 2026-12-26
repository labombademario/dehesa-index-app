// «Dónde está el precio» (hasta 5 años) y los últimos 12 meses: misma lógica que js/price-view.js de la web. No rellena huecos.
export type Verdict = 'lowest' | 'highest' | 'low' | 'mid' | 'high';
export interface Pt { t: number; v: number; p: string }
export interface PriceView {
  range: { pos: number; lo: Pt; hi: Pt; verdict: Verdict; full: boolean; since: string } | null;
  year: { segments: Pt[][]; min: number; max: number; from: number; to: number; change: number | null } | null;
}
const DAY = 864e5;

export function periodTs(p: string): number {
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p); if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  m = /^(\d{4})-(\d{2})$/.exec(p); if (m) return Date.UTC(+m[1], +m[2] - 1, 15);
  m = /^(\d{4})-Q([1-4])$/.exec(p); if (m) return Date.UTC(+m[1], +m[2] * 3 - 2, 15);
  m = /^(\d{4})/.exec(p); return m ? Date.UTC(+m[1], 6, 1) : NaN;
}

export function priceView(points: [string, number][]): PriceView {
  const none: PriceView = { range: null, year: null };
  const rows: Pt[] = points.map(([p, v]) => ({ t: periodTs(p), v, p })).filter(r => isFinite(r.t) && typeof r.v === 'number' && isFinite(r.v)).sort((a, b) => a.t - b.t);
  if (rows.length < 12) return none;
  const last = rows[rows.length - 1], end = last.t;
  let range: PriceView['range'] = null, year: PriceView['year'] = null;
  const win = rows.filter(r => r.t >= end - 5 * 365.25 * DAY - 20 * DAY), span = end - win[0].t;
  if (win.length >= 12 && span >= 700 * DAY) {
    let lo = win[0], hi = win[0];
    win.forEach(r => { if (r.v <= lo.v) lo = r; if (r.v >= hi.v) hi = r; });
    if (hi.v > lo.v) {
      const pos = (last.v - lo.v) / (hi.v - lo.v) * 100;
      const verdict: Verdict = last.v <= lo.v ? 'lowest' : last.v >= hi.v ? 'highest' : pos < 33.4 ? 'low' : pos > 66.6 ? 'high' : 'mid';
      range = { pos, lo, hi, verdict, full: span >= 1780 * DAY, since: win[0].p };
    }
  }
  const yr = rows.filter(r => r.t >= end - 372 * DAY);
  if (yr.length >= 6 && end - yr[0].t >= 300 * DAY) {
    const gaps = yr.slice(1).map((r, i) => r.t - yr[i].t).sort((a, b) => a - b), med = gaps[Math.floor(gaps.length / 2)];
    const segments: Pt[][] = [];
    yr.forEach((r, i) => { if (!i || r.t - yr[i - 1].t > med * 2.5) segments.push([]); segments[segments.length - 1].push(r); });
    const goal = end - 365 * DAY;
    const prev = rows.reduce((b, r) => (Math.abs(r.t - goal) < Math.abs(b.t - goal) ? r : b), rows[0]);
    const change = Math.abs(prev.t - goal) <= 20 * DAY && prev.v > 0 ? (last.v / prev.v - 1) * 100 : null;
    year = { segments, min: Math.min(...yr.map(r => r.v)), max: Math.max(...yr.map(r => r.v)), from: yr[0].t, to: end, change };
  }
  return { range, year };
}
