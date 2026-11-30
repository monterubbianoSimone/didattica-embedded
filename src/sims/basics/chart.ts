/** Grafico a linee in SVG, condiviso dai simulatori dei fondamenti. */
export interface Series { pts: [number, number][]; color: string; width?: number; dash?: string; label?: string }
export interface ChartSpec {
  x: [number, number]; y: [number, number];
  xlog?: boolean; ylog?: boolean;
  series: Series[];
  xLabel: string; yLabel: string;
  fx: (v: number) => string; fy: (v: number) => string;
  xTicks?: number[]; yTicks?: number[];
  marks?: { x: number; y: number; color: string; r?: number }[];
  vlines?: { x: number; color: string; label?: string; dash?: string }[];
  hlines?: { y: number; color: string; label?: string; dash?: string }[];
  bands?: { x0: number; x1: number; color: string; op?: number }[];
  texts?: { x: number; y: number; t: string; color: string; anchor?: string }[];
}

const nice = (span: number, n: number) => { const r = span / n, p = 10 ** Math.floor(Math.log10(r)), f = r / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; };
const logTicks = (a: number, b: number) => { const t: number[] = []; for (let e = Math.ceil(Math.log10(a) - 1e-9); e <= Math.log10(b) + 1e-9; e++) t.push(10 ** e); return t; };

let clipN = 0;
export function drawChart(s: SVGSVGElement, c: ChartSpec) {
  const W = s.clientWidth, H = s.clientHeight;
  if (!W) return;
  const m = { l: 58, r: 16, t: 22, b: 38 };
  const tx = (v: number) => (c.xlog ? Math.log10(Math.max(v, 1e-300)) : v), ty = (v: number) => (c.ylog ? Math.log10(Math.max(v, 1e-300)) : v);
  const [x0, x1] = c.x.map(tx), [y0, y1] = c.y.map(ty);
  const X = (v: number) => m.l + ((tx(v) - x0) / (x1 - x0)) * (W - m.l - m.r);
  const Y = (v: number) => { const yy = (ty(v) - y0) / (y1 - y0); return H - m.b - Math.max(-0.05, Math.min(1.05, yy)) * (H - m.t - m.b); };
  const id = 'bc' + ++clipN;
  let h = `<clipPath id="${id}"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath>`;
  const xt = c.xTicks ?? (c.xlog ? logTicks(c.x[0], c.x[1]) : (() => { const st = nice(c.x[1] - c.x[0], W < 420 ? 4 : 6), a: number[] = []; for (let v = Math.ceil(c.x[0] / st) * st; v <= c.x[1] + 1e-9; v += st) a.push(v); return a; })());
  const yt = c.yTicks ?? (c.ylog ? logTicks(c.y[0], c.y[1]) : (() => { const st = nice(c.y[1] - c.y[0], 5), a: number[] = []; for (let v = Math.ceil(c.y[0] / st) * st; v <= c.y[1] + 1e-9; v += st) a.push(v); return a; })());
  for (const v of yt) h += `<path d="M${m.l},${Y(v)}H${W - m.r}" stroke="var(--line)"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${c.fy(v)}</text>`;
  for (const v of xt) h += `<path d="M${X(v)},${m.t}V${H - m.b}" stroke="var(--line)" opacity=".6"/><text x="${X(v)}" y="${H - m.b + 18}" text-anchor="middle">${c.fx(v)}</text>`;
  for (const b of c.bands ?? []) h += `<rect x="${X(b.x0)}" y="${m.t}" width="${Math.max(0, X(b.x1) - X(b.x0))}" height="${H - m.t - m.b}" fill="${b.color}" opacity="${b.op ?? 0.12}"/>`;
  for (const l of c.hlines ?? []) h += `<path d="M${m.l},${Y(l.y)}H${W - m.r}" stroke="${l.color}" stroke-dasharray="${l.dash ?? '5 4'}"/>` + (l.label ? `<text x="${W - m.r - 4}" y="${Y(l.y) - 6}" text-anchor="end" class="lbl" style="fill:${l.color};font-size:12px">${l.label}</text>` : '');
  for (const l of c.vlines ?? []) h += `<path d="M${X(l.x)},${m.t}V${H - m.b}" stroke="${l.color}" stroke-dasharray="${l.dash ?? '5 4'}"/>` + (l.label ? `<text x="${X(l.x) + 4}" y="${m.t + 12}" class="lbl" style="fill:${l.color};font-size:12px">${l.label}</text>` : '');
  for (const sr of c.series) {
    const d = sr.pts.filter((p) => isFinite(p[0]) && isFinite(p[1])).map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('');
    h += `<path d="${d}" fill="none" stroke="${sr.color}" stroke-width="${sr.width ?? 2.6}" ${sr.dash ? `stroke-dasharray="${sr.dash}"` : ''} stroke-linejoin="round" clip-path="url(#${id})"/>`;
  }
  for (const t of c.texts ?? []) h += `<text x="${X(t.x)}" y="${Y(t.y)}" text-anchor="${t.anchor ?? 'start'}" class="lbl" style="fill:${t.color};font-weight:600;font-size:12px">${t.t}</text>`;
  for (const k of c.marks ?? []) h += `<circle cx="${X(k.x)}" cy="${Y(k.y)}" r="${k.r ?? 6}" fill="${k.color}" stroke="var(--bg)" stroke-width="2"/>`;
  h += `<path d="M${m.l},${m.t}V${H - m.b}H${W - m.r}" stroke="var(--ink)" fill="none"/><text x="${m.l}" y="${m.t - 8}" style="fill:var(--mut)">${c.yLabel}</text><text x="${W - m.r}" y="${H - 4}" text-anchor="end" style="fill:var(--mut)">${c.xLabel}</text>`;
  s.innerHTML = h;
  return { X, Y };
}

/** Numero con prefisso SI (p, n, µ, m, k, M, G). */
export function si(v: number, unit: string, fmt: (v: number, d?: number) => string, digits = 3) {
  if (!isFinite(v)) return '—';
  if (v === 0) return fmt(0, 0) + ' ' + unit;
  const P: [number, string][] = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f']];
  const a = Math.abs(v);
  for (const [k, p] of P) if (a >= k * 0.9995) { const x = v / k, d = Math.max(0, digits - 1 - Math.floor(Math.log10(Math.abs(x) + 1e-12))); return fmt(x, Math.min(d, 3)) + ' ' + p + unit; }
  const x = v / 1e-15;
  return fmt(x, 2) + ' f' + unit;
}

/** Colore di un potenziale: blu (0) → arancione/rosso (max). */
export function vColor(f: number) {
  f = Math.max(0, Math.min(1, f));
  const a = [63, 111, 224], b = [154, 120, 200], c = [232, 80, 60];
  const mix = (p: number[], q: number[], t: number) => p.map((v, i) => Math.round(v + (q[i] - v) * t));
  const r = f < 0.5 ? mix(a, b, f * 2) : mix(b, c, f * 2 - 1);
  return (r[0] << 16) | (r[1] << 8) | r[2];
}
export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
