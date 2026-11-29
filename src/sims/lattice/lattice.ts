import * as THREE from 'three';
import type { Lang } from '../../i18n';
import { makeFormat } from '../core/format';
import { Q, K_B } from '../core/physics';
import { niceStep } from '../core/svg';
import { circleTex, holeTex, makePoints, makeStage, pointsMat, type Stage3D } from '../core/three-kit';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { latticeStrings } from './strings';

export type V3 = [number, number, number];

/* =====================================================================
   Fisica: concentrazioni di portatori con ionizzazione incompleta
   ===================================================================== */
interface Mob { max: number; min: number; Nref: number; a: number; tex: number }
interface Mat { key: string; name: Record<Lang, string>; Eg: (T: number) => number; Nc: number; Nv: number; mun: Mob; mup: Mob; color: number }
const MATS: Mat[] = [
  {
    key: 'Si', name: { it: 'silicio', en: 'silicon' }, Eg: (T) => 1.17 - (4.73e-4 * T * T) / (T + 636), Nc: 2.8e19, Nv: 1.04e19,
    mun: { max: 1417, min: 68.5, Nref: 9.2e16, a: 0.711, tex: -2.5 }, mup: { max: 470.5, min: 44.9, Nref: 2.23e17, a: 0.719, tex: -2.7 }, color: 0x9aa3b2,
  },
  {
    key: 'Ge', name: { it: 'germanio', en: 'germanium' }, Eg: (T) => 0.7437 - (4.774e-4 * T * T) / (T + 235), Nc: 1.04e19, Nv: 6.0e18,
    mun: { max: 3900, min: 850, Nref: 2.6e17, a: 0.56, tex: -1.66 }, mup: { max: 1900, min: 300, Nref: 1e17, a: 1.0, tex: -2.33 }, color: 0x8f9c86,
  },
];
/** Droganti: simbolo ed energia di ionizzazione [eV] nel Si e nel Ge. */
const DOPANTS: Record<'n' | 'p', [string, number, number][]> = {
  n: [['P', 0.045, 0.012], ['As', 0.054, 0.0127], ['Sb', 0.039, 0.0096]],
  p: [['B', 0.045, 0.0104], ['Al', 0.067, 0.0102], ['Ga', 0.072, 0.0108]],
};
const mobility = (m: Mob, N: number, T: number) => {
  const tn = T / 300, max = m.max * tn ** m.tex;
  return m.min + (Math.max(max, m.min * 1.05) - m.min) / (1 + (N / m.Nref) ** m.a);
};
const ex = (x: number) => Math.exp(Math.max(-700, Math.min(700, x)));

function semiconductor(matI: number, type: number, dopI: number, N: number, T: number, E: number) {
  const m = MATS[matI], kT = K_B * T, Eg = m.Eg(T), tn = (T / 300) ** 1.5, Nc = m.Nc * tn, Nv = m.Nv * tn;
  const ni = Math.sqrt(Nc * Nv) * ex(-Eg / (2 * kT));
  const Nd = type === 1 ? N : 0, Na = type === 2 ? N : 0;
  const dl = type === 0 ? null : DOPANTS[type === 1 ? 'n' : 'p'][dopI];
  const Ed = dl ? (matI === 0 ? dl[1] : dl[2]) : 0;
  // neutralità: p + Nd+ = n + Na−  (energie misurate da Ev = 0)
  const f = (EF: number) => {
    const n = Nc * ex((EF - Eg) / kT), p = Nv * ex(-EF / kT);
    const ndp = Nd / (1 + 2 * ex((EF - (Eg - Ed)) / kT)), nam = Na / (1 + 4 * ex((Ed - EF) / kT));
    return { n, p, ndp, nam, d: p + ndp - n - nam };
  };
  let lo = -0.6, hi = Eg + 0.6;
  for (let i = 0; i < 90; i++) { const mid = (lo + hi) / 2; if (f(mid).d > 0) lo = mid; else hi = mid; }
  const EF = (lo + hi) / 2, r = f(EF);
  const Ei = Eg / 2 + (kT / 2) * Math.log(Nv / Nc);
  const ion = type === 1 ? r.ndp / Nd : type === 2 ? r.nam / Na : 1;
  const Ntot = Nd + Na, mun = mobility(m.mun, Ntot, T), mup = mobility(m.mup, Ntot, T);
  const sigma = Q * (r.n * mun + r.p * mup);
  const reg = type === 0 ? 'int' : ni > 0.5 * N ? 'hot' : ion < 0.5 ? 'frz' : 'ext';
  return { kT, Eg, Nc, Nv, ni, n: r.n, p: r.p, EF, Ei, Ed, ion, mun, mup, sigma, rho: 1 / sigma, J: sigma * E, vn: mun * E, vp: mup * E, reg, el: dl ? dl[0] : '' };
}
type Phys = ReturnType<typeof semiconductor>;

/* =====================================================================
   Reticoli: struttura del diamante (3D) e griglia quadrata (2D)
   ===================================================================== */
export interface Bond { a: number; b: number; mid: V3; u: V3; len: number }
export interface Graph { atoms: V3[]; bonds: Bond[]; atomBonds: number[][]; bondNb: number[][]; half: V3; cands: number[]; R: number }
function makeGraph(atoms: V3[], pairs: [number, number][], R: number): Graph {
  const c: V3 = [0, 0, 0];
  atoms.forEach((p) => { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; });
  c[0] /= atoms.length; c[1] /= atoms.length; c[2] /= atoms.length;
  const A = atoms.map((p) => [p[0] - c[0], p[1] - c[1], p[2] - c[2]] as V3);
  const atomBonds: number[][] = A.map(() => []);
  const bonds: Bond[] = pairs.map(([a, b], i) => {
    atomBonds[a].push(i); atomBonds[b].push(i);
    const d: V3 = [A[b][0] - A[a][0], A[b][1] - A[a][1], A[b][2] - A[a][2]], len = Math.hypot(...d);
    return { a, b, mid: [(A[a][0] + A[b][0]) / 2, (A[a][1] + A[b][1]) / 2, (A[a][2] + A[b][2]) / 2], u: [d[0] / len, d[1] / len, d[2] / len], len };
  });
  const bondNb = bonds.map((b, i) => [...new Set([...atomBonds[b.a], ...atomBonds[b.b]])].filter((j) => j !== i));
  const half: V3 = [0, 0, 0];
  A.forEach((p) => { for (let k = 0; k < 3; k++) half[k] = Math.max(half[k], Math.abs(p[k])); });
  const cands = A.map((_, i) => i).filter((i) => atomBonds[i].length === 4);
  return { atoms: A, bonds, atomBonds, bondNb, half, cands, R };
}
export function diamond(n = 2, a = 3.0): Graph {
  const basis: V3[] = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]];
  const all: V3[] = [];
  const seen = new Set<string>();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++)
    for (const off of [0, 0.25]) for (const b of basis) {
      const p: V3 = [(i + b[0] + off) * a, (j + b[1] + off) * a, (k + b[2] + off) * a];
      if (p.some((v) => v > n * a + 1e-6)) continue;
      const key = p.map((v) => v.toFixed(3)).join();
      if (!seen.has(key)) { seen.add(key); all.push(p); }
    }
  const bl = (a * Math.sqrt(3)) / 4;
  const near = (p: V3, q: V3) => Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - bl) < 1e-3;
  let atoms = all;
  for (let pass = 0; pass < 2; pass++) atoms = atoms.filter((p) => atoms.filter((q) => near(p, q)).length >= 2);
  const pairs: [number, number][] = [];
  for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) if (near(atoms[i], atoms[j])) pairs.push([i, j]);
  return makeGraph(atoms, pairs, 0.9);
}
function grid(cols = 9, rows = 6, d = 1.6): Graph {
  const atoms: V3[] = [], pairs: [number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) atoms.push([c * d, -r * d, 0]);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    if (c < cols - 1) pairs.push([i, i + 1]);
    if (r < rows - 1) pairs.push([i, i + cols]);
  }
  return makeGraph(atoms, pairs, 0.62);
}
/** Sceglie k atomi interni ben distanziati. */
function spread(g: Graph, k: number) {
  const out: number[] = [];
  const cand = g.cands.slice();
  if (!cand.length) return out;
  let first = cand[0], best = Infinity;
  for (const i of cand) { const d = Math.hypot(...g.atoms[i]); if (d < best) { best = d; first = i; } }
  out.push(first);
  while (out.length < k) {
    let pick = -1, far = -1;
    for (const i of cand) {
      if (out.includes(i) || out.some((j) => g.atomBonds[j].some((b) => g.bonds[b].a === i || g.bonds[b].b === i))) continue;
      const dmin = Math.min(...out.map((j) => Math.hypot(g.atoms[i][0] - g.atoms[j][0], g.atoms[i][1] - g.atoms[j][1], g.atoms[i][2] - g.atoms[j][2])));
      if (dmin > far) { far = dmin; pick = i; }
    }
    if (pick < 0) break;
    out.push(pick);
  }
  return out;
}

/* =====================================================================
   Motore dei portatori: elettroni di legame, lacune, elettroni liberi
   ===================================================================== */
interface Hole { bond: number; tag: 't' | 'a'; acc: number; timer: number; dying?: boolean }
interface Free { p: V3; v: V3; tag: 't' | 'd' }
interface Dop { atom: number; ion: boolean; ph: number; nrm: V3; busy?: boolean }
interface Flight { from: V3; to: V3; t: number; dur: number; end: () => void }

class Engine {
  g: Graph; dim3: boolean; e: Uint8Array; busy: Uint8Array; holes: Hole[] = []; free: Free[] = []; donors: Dop[] = []; accs: Dop[] = []; flights: Flight[] = [];
  dopAtoms = new Set<number>(); evT = 0; kind: 'i' | 'n' | 'p' = 'i';
  constructor(g: Graph, dim3: boolean) { this.g = g; this.dim3 = dim3; this.e = new Uint8Array(g.bonds.length); this.busy = new Uint8Array(g.bonds.length); }
  reset(kind: 'i' | 'n' | 'p', K: number) {
    this.kind = kind;
    this.e.fill(2); this.busy.fill(0);
    this.holes = []; this.free = []; this.donors = []; this.accs = []; this.flights = [];
    const at = kind === 'i' ? [] : spread(this.g, K);
    this.dopAtoms = new Set(at);
    for (const a of at) {
      const nrm: V3 = this.dim3 ? norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]) : [0, 0, 1];
      const d: Dop = { atom: a, ion: false, ph: Math.random() * 6.28, nrm };
      if (kind === 'n') this.donors.push(d);
      else {
        this.accs.push(d);
        const b = this.g.atomBonds[a][0];
        this.e[b] = 1;
        this.holes.push({ bond: b, tag: 'a', acc: this.accs.length - 1, timer: Math.random() });
      }
    }
  }
  touchesDop(bi: number) { const b = this.g.bonds[bi]; return this.dopAtoms.has(b.a) || this.dopAtoms.has(b.b); }
  fly(from: V3, to: V3, dur: number, end: () => void) { this.flights.push({ from, to, t: 0, dur, end }); }
  orbitPos(d: Dop): V3 {
    const c = this.g.atoms[d.atom], n = d.nrm, R = this.g.R;
    const a = norm(cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(n, a);
    const cs = Math.cos(d.ph) * R, sn = Math.sin(d.ph) * R;
    return [c[0] + a[0] * cs + b[0] * sn, c[1] + a[1] * cs + b[1] * sn, c[2] + a[2] * cs + b[2] * sn];
  }
  rndBond(ok: (i: number) => boolean) {
    const n = this.g.bonds.length;
    for (let k = 0; k < 60; k++) { const i = Math.floor(Math.random() * n); if (ok(i)) return i; }
    for (let i = 0; i < n; i++) if (ok(i)) return i;
    return -1;
  }
  holeSite(h: Hole): V3 { const b = this.g.bonds[h.bond]; return add(b.mid, scale(b.u, 0.17)); }
  /** Un evento alla volta verso i valori dettati dalla fisica. */
  adjust(kIon: number, pairs: number) {
    const g = this.g;
    if (this.kind === 'n') {
      const ion = this.donors.filter((d) => d.ion).length;
      if (ion < kIon) {
        const d = this.donors.find((x) => !x.ion && !x.busy);
        if (d) {
          d.ion = true;
          const from = this.orbitPos(d), to = add(from, scale(this.dirRand(), 1.1));
          this.fly(from, to, 0.45, () => this.free.push({ p: to, v: [0, 0, 0], tag: 'd' }));
          return;
        }
      } else if (ion > kIon) {
        const fi = this.pickFree('d');
        const d = this.donors.find((x) => x.ion && !x.busy);
        if (fi >= 0 && d) {
          const f = this.free.splice(fi, 1)[0];
          d.busy = true;
          this.fly(f.p, this.orbitPos(d), 0.5, () => { d.ion = false; d.busy = false; });
          return;
        }
      }
    }
    if (this.kind === 'p') {
      const ion = this.accs.filter((d) => d.ion).length;
      if (ion < kIon) {
        const h = this.holes.find((x) => x.acc >= 0 && !x.dying && !this.busy[x.bond]);
        if (h) {
          const acc = this.accs[h.acc], nbs = g.bondNb[h.bond].filter((j) => !this.touchesDop(j) && this.e[j] === 2 && !this.busy[j]);
          if (nbs.length) {
            const nb = nbs[Math.floor(Math.random() * nbs.length)], old = h.bond;
            acc.ion = true;
            this.e[nb] = 1; this.busy[old] = 1;
            h.bond = nb; h.acc = -1; h.tag = 'a';
            this.fly(add(g.bonds[nb].mid, scale(g.bonds[nb].u, 0.17)), this.holeSiteOf(old), 0.3, () => { this.e[old] = 2; this.busy[old] = 0; });
            return;
          }
        }
      } else if (ion > kIon) {
        const h = this.holes.find((x) => x.tag === 'a' && x.acc < 0 && !x.dying && !this.busy[x.bond]);
        const ai = this.accs.findIndex((d) => d.ion);
        if (h && ai >= 0) {
          const bA = g.atomBonds[this.accs[ai].atom].find((j) => this.e[j] === 2 && !this.busy[j]);
          if (bA !== undefined) {
            const old = h.bond;
            this.accs[ai].ion = false;
            this.e[bA] = 1; this.busy[old] = 1;
            h.bond = bA; h.acc = ai;
            this.fly(add(g.bonds[bA].mid, scale(g.bonds[bA].u, 0.17)), this.holeSiteOf(old), 0.6, () => { this.e[old] = 2; this.busy[old] = 0; });
            return;
          }
        }
      }
    }
    const th = this.holes.filter((h) => h.tag === 't' && !h.dying).length;
    if (th < pairs) {
      const bi = this.rndBond((i) => this.e[i] === 2 && !this.busy[i] && !this.touchesDop(i));
      if (bi >= 0) {
        this.e[bi] = 1;
        this.holes.push({ bond: bi, tag: 't', acc: -1, timer: 0.6 });
        const b = g.bonds[bi], from = add(b.mid, scale(b.u, 0.17)), to = add(b.mid, scale(this.dirRand(), 1.0));
        this.fly(from, to, 0.5, () => this.free.push({ p: to, v: [0, 0, 0], tag: 't' }));
      }
    } else if (th > pairs) {
      const fi = this.pickFree('t'), h = this.holes.find((x) => x.tag === 't' && !x.dying && !this.busy[x.bond]);
      if (fi >= 0 && h) {
        const f = this.free.splice(fi, 1)[0];
        h.dying = true; this.busy[h.bond] = 1;
        this.fly(f.p, this.holeSite(h), 0.6, () => { this.e[h.bond] = 2; this.busy[h.bond] = 0; this.holes.splice(this.holes.indexOf(h), 1); });
      }
    }
  }
  holeSiteOf(bi: number): V3 { const b = this.g.bonds[bi]; return add(b.mid, scale(b.u, 0.17)); }
  pickFree(tag: 't' | 'd') {
    let i = this.free.findIndex((f) => f.tag === tag);
    if (i < 0 && tag === 'd') i = this.free.findIndex((f) => f.tag === 't');
    return i;
  }
  dirRand(): V3 { return this.dim3 ? norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]) : norm([Math.random() - 0.5, Math.random() - 0.5, 0]); }
  step(dt: number, kIon: number, pairs: number, drift: number, spd: number, hopBias: number) {
    const g = this.g, H = g.half;
    this.evT += dt;
    if (this.evT > 0.28) { this.evT = 0; this.adjust(kIon, pairs); }
    for (const d of this.donors) d.ph += dt * 2.2;
    // elettroni liberi: moto termico casuale + deriva opposta al campo
    for (const f of this.free) {
      for (let k = 0; k < (this.dim3 ? 3 : 2); k++) f.v[k] = f.v[k] * 0.92 + (Math.random() - 0.5) * spd * 0.9;
      f.p[0] += (f.v[0] - drift) * dt; f.p[1] += f.v[1] * dt; if (this.dim3) f.p[2] += f.v[2] * dt;
      const L = H[0] + 0.6;
      if (f.p[0] > L) f.p[0] -= 2 * L; else if (f.p[0] < -L) f.p[0] += 2 * L;
      for (const k of this.dim3 ? [1, 2] : [1]) { const m = H[k] + 0.3; if (f.p[k] > m) { f.p[k] = m; f.v[k] *= -1; } else if (f.p[k] < -m) { f.p[k] = -m; f.v[k] *= -1; } }
    }
    // lacune: un elettrone vicino salta nel posto vuoto
    for (const h of this.holes) {
      if (h.dying || this.busy[h.bond]) continue;
      h.timer -= dt;
      if (h.timer > 0) continue;
      h.timer = (0.45 + Math.random() * 0.5) / (1 + Math.abs(hopBias) * 0.6) / Math.max(0.4, spd);
      const cur = g.bonds[h.bond];
      let nbs: number[];
      if (h.acc >= 0) nbs = g.atomBonds[this.accs[h.acc].atom].filter((j) => j !== h.bond && this.e[j] === 2 && !this.busy[j]);
      else nbs = g.bondNb[h.bond].filter((j) => this.e[j] === 2 && !this.busy[j] && !this.touchesDop(j));
      if (!nbs.length) continue;
      // salto oltre il bordo destro/sinistro: la lacuna rientra dal lato opposto (corrente continua)
      if (h.acc < 0 && hopBias !== 0 && Math.abs(cur.mid[0]) > H[0] - 0.8 && Math.sign(cur.mid[0]) === Math.sign(hopBias) && Math.random() < 0.5) {
        const side = -Math.sign(hopBias);
        const nb = this.rndBond((i) => this.e[i] === 2 && !this.busy[i] && !this.touchesDop(i) && Math.sign(g.bonds[i].mid[0]) === side && Math.abs(g.bonds[i].mid[0]) > H[0] - 0.8);
        if (nb >= 0) { this.e[h.bond] = 2; this.e[nb] = 1; h.bond = nb; continue; }
      }
      const w = nbs.map((j) => Math.exp(hopBias * (g.bonds[j].mid[0] - cur.mid[0])));
      let r = Math.random() * w.reduce((s, x) => s + x, 0), k = 0;
      while (k < nbs.length - 1 && (r -= w[k]) > 0) k++;
      const nb = nbs[k], old = h.bond;
      this.e[nb] = 1; this.busy[old] = 1;
      h.bond = nb;
      this.fly(add(g.bonds[nb].mid, scale(g.bonds[nb].u, -0.17)), this.holeSiteOf(old), 0.22, () => { this.e[old] = 2; this.busy[old] = 0; });
    }
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i];
      f.t += dt;
      if (f.t >= f.dur) { this.flights.splice(i, 1); f.end(); }
    }
  }
  flightPos(f: Flight): V3 { const s = Math.min(1, f.t / f.dur), e = s * s * (3 - 2 * s); return [f.from[0] + (f.to[0] - f.from[0]) * e, f.from[1] + (f.to[1] - f.from[1]) * e, f.from[2] + (f.to[2] - f.from[2]) * e]; }
}
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* =====================================================================
   Simulatore
   ===================================================================== */
export function initLattice(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = latticeStrings(lang);
  const { fmt, fmtExp } = makeFormat(lang);
  const $ = <E extends Element = HTMLElement>(r: string) => root.querySelector(`[data-r="${r}"]`) as E;
  const uid = root.id;
  const sci = (v: number) => (v > 0 ? fmtExp(Math.log10(v), 'cm⁻³') : '0');

  const DEF = { mat: 0, type: Number(root.dataset.type ?? 1), dop: 1, N: 16, T: 300, E: 300 };
  const P: Record<string, number> = { ...DEF };
  const KEY = 'de-lattice';
  loadState(KEY, [P]);
  if (root.dataset.type) P.type = Number(root.dataset.type);

  let M: Phys = semiconductor(P.mat, P.type, P.dop, 10 ** P.N, P.T, P.E);
  const shownDopants = () => (P.type === 0 ? 0 : Math.max(2, Math.min(8, Math.round(2 + (P.N - 14) * 1.2))));
  const targets = () => {
    const K = shownDopants(), kIon = Math.round(K * M.ion);
    const minority = P.type === 0 ? M.ni : Math.min(M.n, M.p);
    const pairs = Math.max(0, Math.min(12, Math.round(Math.log10(Math.max(minority, 1)) - 5)));
    return { kIon, pairs };
  };

  /* ---------- reticoli e motori ---------- */
  const G3 = diamond(2, 3.0), G2 = grid(9, 6, 1.6);
  const E3 = new Engine(G3, true), E2 = new Engine(G2, false);
  let dopKey = '';
  function resetEngines() {
    const kind = P.type === 0 ? 'i' : P.type === 1 ? 'n' : 'p', K = shownDopants();
    E3.reset(kind, K); E2.reset(kind, K);
    build3DDopants(); draw2D();
  }

  /* ---------- 3D ---------- */
  const cv = $<HTMLCanvasElement>('cv'), sv = $<SVGSVGElement>('sv'), stage = $('stage');
  let st: Stage3D | null = null, view: '3d' | '2d' = '3d', paused = false;
  let atomMesh: THREE.InstancedMesh, eMesh: THREE.InstancedMesh, freePts: THREE.Points, holePts: THREE.Points;
  const dopGroup = new THREE.Group();
  const COL = { don: new THREE.Color(0x8a5cf6), acc: new THREE.Color(0xf08c2e) };
  function init3D() {
    st = makeStage(cv);
    if (!st) return;
    const g = G3, dummy = new THREE.Object3D();
    atomMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 24, 16), new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 }), g.atoms.length);
    const bondMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), new THREE.MeshStandardMaterial({ color: 0xb9c0cc, roughness: 0.6, transparent: true, opacity: 0.75 }), g.bonds.length);
    g.bonds.forEach((b, i) => {
      dummy.position.set(...b.mid);
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...b.u));
      dummy.scale.set(1, b.len, 1);
      dummy.updateMatrix();
      bondMesh.setMatrixAt(i, dummy.matrix);
    });
    eMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffc928, emissive: 0x7a5200, roughness: 0.4 }), g.bonds.length * 2);
    freePts = makePoints(80, pointsMat(0.9, circleTex(), 0xffc928));
    holePts = makePoints(80, pointsMat(0.8, holeTex()));
    st.scene.add(atomMesh, bondMesh, eMesh, freePts, holePts, dopGroup);
    st.orb.tx = 0; st.orb.ty = 0; st.orb.ph = 0.42;
    colorAtoms();
  }
  function colorAtoms() {
    if (!st) return;
    const host = new THREE.Color(MATS[P.mat].color);
    G3.atoms.forEach((p, i) => {
      const m = new THREE.Matrix4().makeTranslation(...p);
      const isD = E3.dopAtoms.has(i);
      if (isD) m.scale(new THREE.Vector3(1.25, 1.25, 1.25)).setPosition(...p);
      atomMesh.setMatrixAt(i, m);
      atomMesh.setColorAt(i, isD ? (P.type === 1 ? COL.don : COL.acc) : host);
    });
    atomMesh.instanceMatrix.needsUpdate = true;
    if (atomMesh.instanceColor) atomMesh.instanceColor.needsUpdate = true;
  }
  const dopSprites: { spr: THREE.Sprite; c: HTMLCanvasElement; t: THREE.CanvasTexture; key: string }[] = [];
  const orbitLines: THREE.LineLoop[] = [];
  function dopLabel(spr: { c: HTMLCanvasElement; t: THREE.CanvasTexture; key: string }, sym: string, sign: string, col: string) {
    const key = sym + sign;
    if (spr.key === key) return;
    spr.key = key;
    const x = spr.c.getContext('2d')!;
    x.clearRect(0, 0, 192, 96);
    x.fillStyle = 'rgba(18,20,24,.82)';
    x.beginPath(); if (x.roundRect) x.roundRect(4, 14, sign ? 184 : 120, 68, 30); else x.rect(4, 14, 184, 68); x.fill();
    x.fillStyle = col; x.font = '700 44px Inter, sans-serif'; x.textBaseline = 'middle'; x.fillText(sym, 22, 50);
    if (sign) { x.fillStyle = '#fff'; x.font = '700 48px Inter, sans-serif'; x.fillText(sign, sym.length > 1 ? 120 : 90, 48); }
    spr.t.needsUpdate = true;
  }
  function build3DDopants() {
    if (!st) return;
    dopGroup.clear(); dopSprites.length = 0; orbitLines.length = 0;
    colorAtoms();
    const list = P.type === 1 ? E3.donors : E3.accs;
    list.forEach((d) => {
      const c = document.createElement('canvas'); c.width = 192; c.height = 96;
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
      spr.scale.set(1.2, 0.6, 1); spr.renderOrder = 9;
      const p = G3.atoms[d.atom];
      spr.position.set(p[0], p[1] + 0.75, p[2]);
      dopGroup.add(spr);
      dopSprites.push({ spr, c, t, key: '' });
      if (P.type === 1) {
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k < 48; k++) { const ph = (k / 48) * Math.PI * 2; const q = E3.orbitPos({ ...d, ph }); pts.push(new THREE.Vector3(...q)); }
        const ln = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffc928, transparent: true, opacity: 0.45 }));
        dopGroup.add(ln); orbitLines.push(ln);
      }
    });
  }
  const dummy = new THREE.Object3D();
  function upd3D() {
    if (!st) return;
    const g = G3, en = E3;
    let k = 0;
    const put = (p: V3, s: number) => { dummy.position.set(...p); dummy.scale.setScalar(s); dummy.updateMatrix(); eMesh.setMatrixAt(k++, dummy.matrix); };
    g.bonds.forEach((b, i) => {
      const n = en.e[i];
      put(add(b.mid, scale(b.u, -0.17)), n >= 1 ? 1 : 0);
      put(add(b.mid, scale(b.u, 0.17)), n >= 2 ? 1 : 0);
    });
    eMesh.instanceMatrix.needsUpdate = true;
    const fp = freePts.geometry.attributes.position as THREE.BufferAttribute;
    let j = 0;
    const fput = (p: V3) => { if (j < 80) fp.setXYZ(j++, p[0], p[1], p[2]); };
    for (const f of en.free) fput(f.p);
    for (const f of en.flights) fput(en.flightPos(f));
    en.donors.forEach((d) => { if (!d.ion && !d.busy) fput(en.orbitPos(d)); });
    while (j < 80) fp.setXYZ(j++, 0, -999, 0);
    fp.needsUpdate = true;
    const hp = holePts.geometry.attributes.position as THREE.BufferAttribute;
    let h = 0;
    for (const x of en.holes) if (h < 80 && !x.dying) { const p = en.holeSite(x); hp.setXYZ(h++, p[0], p[1], p[2]); }
    while (h < 80) hp.setXYZ(h++, 0, -999, 0);
    hp.needsUpdate = true;
    const list = P.type === 1 ? en.donors : en.accs;
    list.forEach((d, i) => {
      if (dopSprites[i]) dopLabel(dopSprites[i], M.el, d.ion ? (P.type === 1 ? '+' : '−') : '', P.type === 1 ? '#c4a8ff' : '#ffb979');
      if (orbitLines[i]) orbitLines[i].visible = !d.ion;
    });
  }

  /* ---------- reticolo piano (SVG) ---------- */
  let map2: { X: (v: number) => number; Y: (v: number) => number; s: number } | null = null;
  let c2: Record<string, SVGElement[]> = {};
  function draw2D() {
    const W = sv.clientWidth, H = sv.clientHeight;
    if (!W) return;
    const g = G2, hx = g.half[0] + 1.0, hy = g.half[1] + 1.0, s = Math.min((W - 20) / (2 * hx), (H - 50) / (2 * hy));
    const X = (x: number) => W / 2 + x * s, Y = (y: number) => H / 2 + 14 - y * s;
    map2 = { X, Y, s };
    const host = MATS[P.mat].key;
    let h = '';
    if (P.E > 0) h += `<g class="lbl"><path d="M${W - 120},22H${W - 40}" stroke="var(--fld)" stroke-width="3"/><path d="M${W - 48},15L${W - 38},22L${W - 48},29" fill="none" stroke="var(--fld)" stroke-width="3"/><text x="${W - 130}" y="27" text-anchor="end" style="fill:var(--fld);font-weight:600">E</text></g>`;
    for (const b of g.bonds) {
      const A = g.atoms[b.a], B = g.atoms[b.b], ox = -b.u[1] * 4, oy = b.u[0] * 4;
      for (const o of [-1, 1]) h += `<path d="M${X(A[0]) + ox * o},${Y(A[1]) - oy * o}L${X(B[0]) + ox * o},${Y(B[1]) - oy * o}" stroke="var(--bondc)" stroke-width="2"/>`;
    }
    g.atoms.forEach((p, i) => {
      const isD = E2.dopAtoms.has(i), col = isD ? (P.type === 1 ? 'var(--don)' : 'var(--acc2)') : 'var(--host)';
      const sym = isD ? M.el : host, r = Math.max(10, Math.min(17, s * 0.3));
      h += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${r}" fill="${col}" stroke="var(--bg)" stroke-width="2"/><text x="${X(p[0])}" y="${Y(p[1]) + 4.5}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:${r > 13 ? 13 : 11}px">${sym}</text>`;
    });
    const dl = P.type === 1 ? E2.donors : E2.accs;
    h += dl.map(() => `<circle class="orb" r="${g.R * s}" fill="none" stroke="var(--e)" stroke-dasharray="3 4" stroke-width="1.5"/>`).join('');
    h += dl.map(() => `<text class="chg" text-anchor="middle"></text>`).join('');
    h += Array.from({ length: g.bonds.length * 2 }, () => '<circle class="be" r="3.4" fill="var(--e)" stroke="#6a4b00" stroke-width=".6"/>').join('');
    h += Array.from({ length: 40 }, () => '<circle class="ho" r="5" fill="#fff" stroke="#b03a48" stroke-width="2"/>').join('');
    h += Array.from({ length: 60 }, () => '<circle class="fe" r="6.5" fill="var(--e)" stroke="#6a4b00" stroke-width="1.4"/>').join('');
    sv.innerHTML = h;
    c2 = { be: [...sv.querySelectorAll<SVGElement>('.be')], ho: [...sv.querySelectorAll<SVGElement>('.ho')], fe: [...sv.querySelectorAll<SVGElement>('.fe')], orb: [...sv.querySelectorAll<SVGElement>('.orb')], chg: [...sv.querySelectorAll<SVGElement>('.chg')] };
  }
  function upd2D() {
    if (!map2 || !c2.be) return;
    const { X, Y } = map2, en = E2, g = G2;
    const set = (el: SVGElement, p: V3 | null) => {
      if (!p) { el.setAttribute('visibility', 'hidden'); return; }
      el.setAttribute('visibility', 'visible'); el.setAttribute('cx', X(p[0]).toFixed(1)); el.setAttribute('cy', Y(p[1]).toFixed(1));
    };
    g.bonds.forEach((b, i) => {
      const off: V3 = [-b.u[1] * 0.0, b.u[0] * 0.0, 0];
      set(c2.be[2 * i], en.e[i] >= 1 ? add(add(b.mid, scale(b.u, -0.22)), off) : null);
      set(c2.be[2 * i + 1], en.e[i] >= 2 ? add(b.mid, scale(b.u, 0.22)) : null);
    });
    let h = 0;
    for (const x of en.holes) if (h < 40 && !x.dying) { const b = g.bonds[x.bond]; set(c2.ho[h++], add(b.mid, scale(b.u, 0.22))); }
    while (h < 40) set(c2.ho[h++], null);
    let j = 0;
    const fput = (p: V3) => { if (j < 60) set(c2.fe[j++], p); };
    for (const f of en.free) fput(f.p);
    for (const f of en.flights) fput(en.flightPos(f));
    en.donors.forEach((d) => { if (!d.ion && !d.busy) fput(en.orbitPos(d)); });
    while (j < 60) set(c2.fe[j++], null);
    const dl = P.type === 1 ? en.donors : en.accs;
    dl.forEach((d, i) => {
      const p = g.atoms[d.atom];
      if (c2.orb[i]) { c2.orb[i].setAttribute('cx', String(X(p[0]))); c2.orb[i].setAttribute('cy', String(Y(p[1]))); c2.orb[i].setAttribute('visibility', P.type === 1 && !d.ion ? 'visible' : 'hidden'); }
      const t = c2.chg[i];
      if (t) {
        t.setAttribute('x', String(X(p[0]) + 18)); t.setAttribute('y', String(Y(p[1]) - 14));
        t.textContent = d.ion ? (P.type === 1 ? '+' : '−') : '';
        t.setAttribute('style', `font-weight:800;font-size:20px;fill:${P.type === 1 ? 'var(--don)' : 'var(--acc2)'};paint-order:stroke;stroke:var(--bg);stroke-width:4px`);
      }
    });
  }

  /* ---------- controlli ---------- */
  const PSL = [
    { k: 'N', min: 14, max: 19, st: 0.05, f: (v: number) => fmtExp(v, 'cm⁻³') },
    { k: 'T', min: 20, max: 700, st: 5, f: (v: number) => `${fmt(v, 0)} K (${fmt(v - 273.15, 0)} °C)` },
    { k: 'E', min: 0, max: 2000, st: 10, f: (v: number) => fmt(v, 0) + ' V/cm' },
  ];
  $('psl').innerHTML = PSL.map((s) => sliderHTML(`${uid}-${s.k}`, S.params[s.k][0], S.params[s.k][1])).join('');
  PSL.forEach((s) => root.querySelector(`#${uid}-${s.k}`)!.addEventListener('input', (e) => { P[s.k] = +(e.target as HTMLInputElement).value; refresh(); }));
  const seg = (r: string, items: string[], cur: number, cb: (i: number) => void) => {
    const el = $(r);
    el.innerHTML = items.map((t, i) => `<button class="btn${i === cur ? ' pri' : ''}" data-i="${i}">${t}</button>`).join('');
    el.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => cb(Number(b.dataset.i))));
  };
  function syncControls() {
    for (const s of PSL) {
      const el = root.querySelector<HTMLElement>(`#${uid}-${s.k}`)?.closest<HTMLElement>('.sl');
      if (el) el.style.display = s.k === 'N' && P.type === 0 ? 'none' : '';
      syncSlider(root, `${uid}-${s.k}`, s.min, s.max, s.st, P[s.k], s.f(P[s.k]));
    }
    seg('mat', MATS.map((m) => m.key), P.mat, (i) => { P.mat = i; refresh(); });
    seg('type', S.types, P.type, (i) => { P.type = i; refresh(); });
    const dl = P.type === 0 ? [] : DOPANTS[P.type === 1 ? 'n' : 'p'];
    $('dopbox').style.display = P.type === 0 ? 'none' : '';
    seg('dop', dl.map((d) => `${d[0]} <small>${(S.elements as Record<string, string>)[d[0]].replace(/^(il |l')/, '')}</small>`), P.dop, (i) => { P.dop = i; refresh(); });
  }
  root.querySelectorAll<HTMLButtonElement>('[data-pre]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.pre;
    if (t === 'pure') Object.assign(P, { mat: 0, type: 0, T: 300 });
    if (t === 'n300') Object.assign(P, { type: 1, N: 16, T: 300 });
    if (t === 'p300') Object.assign(P, { type: 2, N: 16, T: 300 });
    if (t === 'cold') Object.assign(P, { T: 40, type: P.type || 1 });
    if (t === 'hot') Object.assign(P, { T: 650 });
    refresh();
  }));
  $('rst').addEventListener('click', () => { Object.assign(P, DEF); refresh(); });
  $('pz').addEventListener('click', () => { paused = !paused; $('pz').textContent = S.pause(paused); });
  const tabs = { '3d': $('t-3d'), '2d': $('t-2d') };
  function setView(v: '3d' | '2d') {
    view = v;
    for (const k in tabs) tabs[k as keyof typeof tabs].setAttribute('aria-selected', String(k === v));
    const show3 = v === '3d' && !!st;
    cv.style.display = show3 ? 'block' : 'none';
    sv.style.display = show3 ? 'none' : 'block';
    $('rv').style.display = v === '3d' ? '' : 'none';
    $('cap').textContent = st || v !== '3d' ? S.caps[v] : S.noGL;
    if (!show3) { view = '2d'; draw2D(); }
  }
  for (const k in tabs) tabs[k as keyof typeof tabs].addEventListener('click', () => setView(k as '3d' | '2d'));
  $('rv').addEventListener('click', () => st?.reset());

  /* ---------- grafici ---------- */
  function drawBand() {
    const s = $<SVGSVGElement>('band'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const m = { l: 56, r: 16, t: 16, b: 16 }, Eg = M.Eg, lo = -0.35, hi = Eg + 0.35;
    const Y = (e: number) => m.t + ((hi - e) / (hi - lo)) * (H - m.t - m.b), x0 = m.l, x1 = W - m.r;
    let h = `<rect x="${x0}" y="${m.t}" width="${x1 - x0}" height="${Y(Eg) - m.t}" fill="var(--ch)" opacity=".13"/><rect x="${x0}" y="${Y(0)}" width="${x1 - x0}" height="${H - m.b - Y(0)}" fill="var(--p)" opacity=".45"/>`;
    h += `<path d="M${x0},${Y(Eg)}H${x1}M${x0},${Y(0)}H${x1}" stroke="var(--ink)" stroke-width="2"/>`;
    h += `<path d="M${x0},${Y(M.Ei)}H${x1}" stroke="var(--mut)" stroke-dasharray="4 5"/>`;
    const nDots = (c: number) => Math.max(0, Math.min(30, Math.round((Math.log10(Math.max(c, 1)) - 4) * 1.8)));
    let sd = 11;
    const r2 = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < nDots(M.n); i++) h += `<circle cx="${x0 + 8 + r2() * (x1 - x0 - 16)}" cy="${Y(Eg) - 5 - r2() * Math.min(26, Y(Eg) - m.t - 8)}" r="4" fill="var(--e)" stroke="#6a4b00" stroke-width=".8"/>`;
    for (let i = 0; i < nDots(M.p); i++) h += `<circle cx="${x0 + 8 + r2() * (x1 - x0 - 16)}" cy="${Y(0) + 5 + r2() * Math.min(26, H - m.b - Y(0) - 8)}" r="4" fill="#fff" stroke="#b03a48" stroke-width="1.6"/>`;
    if (P.type) {
      const lev = P.type === 1 ? Eg - M.Ed : M.Ed, K = 10, kI = Math.round(K * M.ion);
      h += `<path d="M${x0 + 4},${Y(lev)}H${x1 - 4}" stroke="${P.type === 1 ? 'var(--don)' : 'var(--acc2)'}" stroke-dasharray="8 6" stroke-width="2"/>`;
      for (let i = 0; i < K; i++) {
        const cx = x0 + ((i + 0.5) / K) * (x1 - x0), cy = Y(lev), ion = i < kI;
        const badge = (col: string, sign: string) => `<circle cx="${cx}" cy="${cy}" r="7.5" fill="${col}"/><path d="M${cx - 4},${cy}h8${sign === '+' ? `M${cx},${cy - 4}v8` : ''}" stroke="#fff" stroke-width="2"/>`;
        if (P.type === 1) h += ion ? badge('var(--don)', '+') : `<circle cx="${cx}" cy="${cy}" r="4.5" fill="var(--e)" stroke="#6a4b00"/>`;
        else h += ion ? badge('var(--acc2)', '−') : `<circle cx="${cx}" cy="${cy}" r="4.5" fill="#fff" stroke="#b03a48" stroke-width="1.6"/>`;
      }
    }
    h += `<path d="M${x0},${Y(M.EF)}H${x1}" stroke="var(--acc)" stroke-width="2.5"/>`;
    const L = (e: number, t: string, st = '') => `<text x="${m.l - 8}" y="${Y(e) + 4}" text-anchor="end" style="${st}">${t}</text>`;
    h += L(Eg, 'E<tspan dy="3" font-size="10">c</tspan>') + L(0, 'E<tspan dy="3" font-size="10">v</tspan>') + `<text x="${m.l - 8}" y="${Y(M.EF) + (Math.abs(M.EF - M.Ei) < 0.05 ? 16 : 4)}" text-anchor="end" style="fill:var(--acc);font-weight:700">E<tspan dy="3" font-size="10">F</tspan></text>`;
    if (Math.abs(M.EF - M.Ei) > 0.05) h += L(M.Ei, 'E<tspan dy="3" font-size="10">i</tspan>', 'fill:var(--mut)');
    {
      const R = (y: number, t: string, st = '') => `<text x="${x1 - 8}" y="${y}" text-anchor="end" class="lbl" style="${st}">${t}</text>`;
      h += R(m.t + 16, S.band.cb, 'font-weight:600') + R(H - m.b - 8, S.band.vb, 'font-weight:600');
      const gy = (Y(Eg) + Y(0)) / 2, lev = P.type === 1 ? Eg - M.Ed : M.Ed;
      const gapY = P.type ? (Math.abs(Y(lev) - gy) < 30 ? gy + (P.type === 1 ? 34 : -34) : gy) : gy;
      h += R(gapY - 4, `${S.band.gap}: E<tspan dy="3" font-size="10">g</tspan><tspan dy="-3"> = ${fmt(Eg, 2)} eV</tspan>`, 'fill:var(--mut)');
      if (P.type) h += R(Y(lev) + (P.type === 1 ? 24 : -14), S.band.don && (P.type === 1 ? S.band.don : S.band.acc), `fill:${P.type === 1 ? 'var(--don)' : 'var(--acc2)'};font-weight:600`);
    }
    s.innerHTML = h;
  }
  let ntKey = '', ntCache: { T: number; maj: number; min: number; ni: number }[] = [];
  function drawNT() {
    const s = $<SVGSVGElement>('nt'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const key = [P.mat, P.type, P.dop, P.N].join();
    if (key !== ntKey) {
      ntKey = key;
      ntCache = [];
      for (let i = 0; i <= 140; i++) {
        const T = 20 + (680 * i) / 140, r = semiconductor(P.mat, P.type, P.dop, 10 ** P.N, T, 0);
        ntCache.push({ T, maj: P.type === 2 ? r.p : r.n, min: P.type === 2 ? r.n : r.p, ni: r.ni });
      }
    }
    const m = { l: 56, r: 14, t: 18, b: 36 }, ylo = 4, yhi = 20;
    const X = (T: number) => m.l + ((T - 20) / 680) * (W - m.l - m.r), Y = (v: number) => H - m.b - ((Math.log10(Math.max(v, 10 ** ylo)) - ylo) / (yhi - ylo)) * (H - m.t - m.b);
    let h = '';
    for (let e = ylo; e <= yhi; e += 4) h += `<path d="M${m.l},${Y(10 ** e)}H${W - m.r}" stroke="var(--line)"/><text x="${m.l - 6}" y="${Y(10 ** e) + 4}" text-anchor="end">10<tspan dy="-6" font-size="10">${e}</tspan></text>`;
    const xs = W < 420 ? 200 : 100;
    for (let T = 100; T <= 700; T += xs) h += `<text x="${X(T)}" y="${H - m.b + 18}" text-anchor="middle">${T}</text>`;
    h += `<path d="M${m.l},${m.t}V${H - m.b}H${W - m.r}" stroke="var(--ink)" fill="none"/><text x="${W - m.r}" y="${H - 4}" text-anchor="end" style="fill:var(--mut)">${S.ntAxis[0]}</text><text x="${m.l}" y="${m.t - 6}" style="fill:var(--mut)">${S.ntAxis[1]}</text>`;
    const line = (f: (d: (typeof ntCache)[0]) => number, st: string, w: number, da = '') => `<path d="${ntCache.map((d, i) => (i ? 'L' : 'M') + X(d.T).toFixed(1) + ',' + Y(f(d)).toFixed(1)).join('')}" fill="none" stroke="${st}" stroke-width="${w}" ${da}/>`;
    h += line((d) => d.ni, 'var(--mut)', 1.5, 'stroke-dasharray="5 4"');
    if (P.type) {
      h += line((d) => d.min, 'color-mix(in srgb,var(--ink) 45%,transparent)', 1.5);
      h += `<path d="M${m.l},${Y(10 ** P.N)}H${W - m.r}" stroke="var(--fld)" stroke-dasharray="2 4"/><text x="${W - m.r - 4}" y="${Y(10 ** P.N) - 6}" text-anchor="end" class="lbl" style="fill:var(--fld)">N</text>`;
    }
    h += line((d) => d.maj, 'var(--acc)', 3);
    if (W >= 420) {
      const lastD = ntCache[Math.round(ntCache.length * 0.86)], at = (v: number, t: string, st: string, dy = 0) => `<text x="${X(lastD.T) - 6}" y="${Y(v) + dy}" text-anchor="end" class="lbl" style="${st}">${t}</text>`;
      if (P.type) h += at(lastD.min, S.ntSeries[1], 'fill:var(--mut)', 16);
      h += at(lastD.ni, 'n<tspan dy="3" font-size="10">i</tspan>', 'fill:var(--mut)', P.type ? -8 : 16);
    }
    const cx = X(P.T);
    h += `<path d="M${cx},${m.t}V${H - m.b}" stroke="var(--acc)" stroke-dasharray="3 3"/><circle cx="${cx}" cy="${Y(P.type === 2 ? M.p : M.n)}" r="6" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/>`;
    if (P.type && W >= 420) {
      const fz = ntCache.find((d) => d.maj > 0.5 * 10 ** P.N), hot = ntCache.find((d) => d.ni > 0.5 * 10 ** P.N);
      const t1 = fz ? fz.T : 20, t2 = hot ? hot.T : 700, ly = m.t + 14;
      if (t1 > 60) h += `<text x="${(X(20) + X(t1)) / 2}" y="${ly}" text-anchor="middle" class="lbl" style="fill:var(--mut)">${S.ntRegions[0]}</text>`;
      h += `<text x="${(X(t1) + X(t2)) / 2}" y="${ly}" text-anchor="middle" class="lbl" style="fill:var(--mut)">${S.ntRegions[1]}</text>`;
      if (t2 < 640) h += `<text x="${(X(t2) + X(700)) / 2}" y="${ly}" text-anchor="middle" class="lbl" style="fill:var(--mut)">${S.ntRegions[2]}</text>`;
    }
    s.innerHTML = h;
  }

  /* ---------- testi ---------- */
  const REGC: Record<string, string> = { int: 'var(--mut)', frz: '#5a6fd6', ext: 'var(--ok)', hot: 'var(--warn)' };
  const fmtV = (v: number) => (v >= 1e5 ? fmt(v / 1e5, 1) + ' km/s' : fmt(v / 100, 1) + ' m/s');
  function texts() {
    const m = M, maj = P.type === 2 ? m.p : m.n;
    $('bigL').textContent = S.bigLabel(P.type === 2 ? S.holes : S.electrons);
    $('big').textContent = sci(maj);
    const bd = $('badge');
    bd.textContent = S.regimes[m.reg]; bd.style.background = REGC[m.reg];
    const rho = m.rho, rhoS = rho >= 1e3 ? fmt(rho / 1e3, 1) + ' kΩ·cm' : rho >= 1 ? fmt(rho, 2) + ' Ω·cm' : fmt(rho * 1e3, 1) + ' mΩ·cm';
    const kv = [sci(m.n), sci(m.p), P.type ? fmt(m.ion * 100, 0) + '%' : '—', sci(m.ni), fmt(m.EF - m.Ei, 3) + ' eV', rhoS];
    $('kv').innerHTML = S.kv.map((a, i) => `<div><span>${a}</span><b>${kv[i]}</b></div>`).join('');
    const el = P.type ? (S.elements as Record<string, string>)[m.el] : '';
    const J = m.J, Js = J >= 1 ? fmt(J, 1) + ' A/cm²' : fmt(J * 1e3, 2) + ' mA/cm²';
    const t = S.explain({
      type: P.type, reg: m.reg, mat: MATS[P.mat].name[lang], el, Ed: fmt(m.Ed, 3), kT: fmt(m.kT, 4), ion: fmt(m.ion * 100, 0), n: sci(m.n), p: sci(m.p), ni: sci(m.ni), N: sci(10 ** P.N), T: fmt(P.T, 0), Eg: fmt(m.Eg, 2), vn: fmtV(m.vn), vp: fmtV(m.vp), J: Js, E: P.E,
    });
    $('eh').textContent = t[0];
    $('et').innerHTML = t.slice(1).map((p) => `<p>${p}</p>`).join('');
    $('ef').innerHTML = `n<sub>i</sub> = √(N<sub>c</sub>N<sub>v</sub>)·e<sup>−E<sub>g</sub>/2kT</sup> = ${sci(m.ni)}<br>n·p = n<sub>i</sub>² &nbsp;·&nbsp; p + N<sub>D</sub><sup>+</sup> = n + N<sub>A</sub><sup>−</sup><br>N<sub>D</sub><sup>+</sup> = N<sub>D</sub> / (1 + 2e<sup>(E<sub>F</sub>−E<sub>D</sub>)/kT</sup>)<br>σ = q(nμ<sub>n</sub> + pμ<sub>p</sub>), μ<sub>n</sub> = ${fmt(m.mun, 0)}, μ<sub>p</sub> = ${fmt(m.mup, 0)} cm²/V·s`;
  }

  function refresh() {
    syncControls();
    M = semiconductor(P.mat, P.type, P.dop, 10 ** P.N, P.T, P.E);
    const dk = [P.type, shownDopants(), P.dop].join();
    if (dk !== dopKey) { dopKey = dk; resetEngines(); } else { colorAtoms(); if (view === '2d') draw2D(); }
    texts(); drawBand(); drawNT();
    saveState(KEY, [P]);
  }

  /* ---------- avvio ---------- */
  init3D();
  refresh();
  if (st) { st.resize(stage.clientWidth, stage.clientHeight, 8); st.orb.rad = 15; st.place(); }
  setView(st ? '3d' : '2d');
  const ro = new ResizeObserver(() => { if (st) st.resize(stage.clientWidth, stage.clientHeight, 8); if (view === '2d') draw2D(); drawBand(); drawNT(); });
  ro.observe(stage); ro.observe($('band')); ro.observe($('nt'));
  const vis = whenVisible(root);
  let last = performance.now();
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (vis.visible && !paused) {
      const tg = targets(), spd = Math.max(0.15, Math.min(1.6, 0.7 * Math.sqrt(P.T / 300)));
      const drift = Math.min(2.2, (M.mun * P.E) / 6e5), bias = Math.min(3, (M.mup * P.E) / 1.5e5);
      const en = view === '3d' ? E3 : E2;
      en.step(dt, tg.kIon, tg.pairs, drift, spd, bias);
      if (view === '3d' && st) { upd3D(); st.renderer.render(st.scene, st.cam); } else upd2D();
    } else if (vis.visible && view === '3d' && st) st.renderer.render(st.scene, st.cam);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
