export type Pt = [number, number];
export type Mapper = (v: number) => number;

/** Passo "bello" per le tacche di un asse (1, 2, 5 × 10^n). */
export function niceStep(m: number, n = 5) {
  const r = m / n, p = 10 ** Math.floor(Math.log10(r)), f = r / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}

/** Percorso SVG chiuso da un poligono in coordinate di scena. */
export const pathOf = (a: Pt[], X: Mapper, Y: Mapper) =>
  'M' + a.map((p) => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('L') + 'Z';

/** Freccia centrata in (cx,cy) con direzione (dx,dy) in pixel schermo. */
export function arrowSvg(cx: number, cy: number, dx: number, dy: number, len: number, w: number) {
  const hx = cx + (dx * len) / 2, hy = cy + (dy * len) / 2, tx = cx - (dx * len) / 2, ty = cy - (dy * len) / 2;
  const h = Math.min(7, len * 0.45), px = -dy, py = dx, f = (v: number) => v.toFixed(1);
  return `<path d="M${f(tx)},${f(ty)}L${f(hx)},${f(hy)}M${f(hx - dx * h + px * h * 0.55)},${f(hy - dy * h + py * h * 0.55)}L${f(hx)},${f(hy)}L${f(hx - dx * h - px * h * 0.55)},${f(hy - dy * h - py * h * 0.55)}" stroke="var(--fld)" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** Lunghezza di una freccia di campo [px] in scala logaritmica (1 kV/cm … 10 MV/cm). */
export const fieldLen = (E: number) => Math.max(7, Math.min(34, 6 + 8 * Math.log10(Math.max(Math.abs(E), 1e3) / 1e3)));

/** Assi cartesiani con griglia; restituisce markup e funzioni di mappatura. */
export function axes(
  W: number, H: number, m: { l: number; r: number; t: number; b: number },
  xm: number, ym: number, xs: number, ys: number, xl: string, yl: string,
  xf: (v: number) => string, yf: (v: number) => string,
) {
  let h = '';
  const X = (v: number) => m.l + (v / xm) * (W - m.l - m.r);
  const Y = (v: number) => H - m.b - (v / ym) * (H - m.t - m.b);
  const every = W < 420 ? 2 : 1;
  for (let v = 0; v <= ym * 1.0001; v += ys)
    h += `<path d="M${m.l},${Y(v)}H${W - m.r}" stroke="var(--line)"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${yf(v)}</text>`;
  for (let v = 0, i = 0; v <= xm * 1.0001; v += xs, i++)
    if (i % every === 0) h += `<text x="${X(v)}" y="${H - m.b + 18}" text-anchor="middle">${xf(v)}</text>`;
  h += `<path d="M${m.l},${m.t}V${H - m.b}H${W - m.r}" stroke="var(--ink)" fill="none"/><text x="${W - m.r}" y="${H - 6}" text-anchor="end" style="fill:var(--mut)">${xl}</text><text x="${m.l}" y="${m.t - 6}" style="fill:var(--mut)">${yl}</text>`;
  return { h, X, Y };
}
