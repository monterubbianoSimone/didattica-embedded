import * as THREE from 'three';
import type { Lang } from '../../i18n';
import { makeFormat } from '../core/format';
import { Q, EPS_SI, EPS_OX, thermalVoltage, intrinsic } from '../core/physics';
import { axes, arrowSvg, fieldLen, niceStep, pathOf, type Pt } from '../core/svg';
import {
  boxMesh, circleTex, clearGroup, extrudeMesh, fieldArrow, holeTex, makeLabel, makePoints, makeStage,
  pointsMat, setLabel, shapeMesh, stdMat, type Stage3D,
} from '../core/three-kit';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { mosfetStrings } from './strings';

/**
 * Simulatore MOSFET (NMOS o PMOS).
 * Il PMOS è calcolato come un NMOS "specchiato": tensioni V' = V_DD − V. Le formule restano identiche,
 * cambiano solo i nomi (V_SG al posto di V_GS…), i colori e i versi di correnti e campi.
 */
export function initMosfet(root: HTMLElement) {
  const PM = root.dataset.type === 'p';
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = mosfetStrings(lang, PM);
  const { fmt, fmtI, fmtE, fmtExp } = makeFormat(lang);
  const $ = <E extends Element = HTMLElement>(r: string) => root.querySelector(`[data-r="${r}"]`) as E;
  const uid = root.id;

  /* ---------- stato ---------- */
  const DEF_P = { VDD: 5, VT0: 0.7, NA: 17, tox: 10, mu: PM ? 150 : 400, W: 2, L: 1, lam: 0.05, CL: 50, T: 300 };
  const DEF_V = PM ? { G: 0, D: 3, S: 5, B: 5 } : { G: 5, D: 2, S: 0, B: 0 };
  const P: Record<string, number> = { ...DEF_P };
  const V: Record<string, number> = { ...DEF_V };
  const KEY = 'de-mosfet-' + (PM ? 'p' : 'n');
  loadState(KEY, [P, V]);

  /* ---------- fisica ---------- */
  type Base = ReturnType<typeof base>;
  function base() {
    const kT = thermalVoltage(P.T), NA = 10 ** P.NA, ni = intrinsic(P.T);
    const phiF = kT * Math.log(NA / ni), tp = 2 * phiF, Cox = EPS_OX / (P.tox * 1e-7);
    const gam = Math.sqrt(2 * Q * EPS_SI * NA) / Cox, kp = P.mu * Cox, beta = (kp * P.W) / P.L;
    return { kT, NA, ni, phiF, tp, Cox, gam, kp, beta };
  }
  function core(b: Base, VGS: number, VDS: number, VSB: number) {
    VSB = Math.max(VSB, -b.tp * 0.9);
    const VT = P.VT0 + b.gam * (Math.sqrt(b.tp + VSB) - Math.sqrt(b.tp)), Vov = VGS - VT;
    let reg: 'off' | 'lin' | 'sat', I: number, Vdse = 0, F = 0;
    if (Vov <= 0) {
      reg = 'off';
      const n = 1.5; // corrente di sottosoglia (esponenziale)
      I = b.beta * 2 * n * b.kT * b.kT * Math.exp(Vov / (n * b.kT)) * (1 - Math.exp(-VDS / b.kT));
    } else {
      Vdse = Math.min(VDS, Vov);
      reg = VDS < Vov ? 'lin' : 'sat';
      F = Vov * Vdse - (Vdse * Vdse) / 2;
      I = b.beta * F * (1 + P.lam * VDS);
    }
    return { VT, Vov, reg, I, Vdse, F, VSB };
  }
  const ids = (b: Base, g: number, d: number, s: number, bb: number) => {
    const lo = Math.min(d, s), hi = Math.max(d, s), c = core(b, g - lo, hi - lo, lo - bb);
    return d < s ? -c.I : c.I;
  };
  const mv = () => (PM ? { G: P.VDD - V.G, D: P.VDD - V.D, S: P.VDD - V.S, B: P.VDD - V.B } : { ...V });
  function model() {
    const Vm = mv(), b = base(), swap = Vm.D < Vm.S - 1e-3, vs = Math.min(Vm.D, Vm.S), vd = Math.max(Vm.D, Vm.S);
    const VGS = Vm.G - vs, VDS = vd - vs, c = core(b, VGS, VDS, vs - Vm.B);
    const { Vov, reg, F, VSB } = c;
    let up = 1;
    if (reg === 'sat') up = 1 - Math.min(0.3, P.lam * (VDS - Vov) * 1.5);
    const Qref = Math.max(P.VDD - P.VT0, 0.5);
    const Qv = (u: number) => {
      if (Vov <= 0 || u > up) return 0;
      const uu = reg === 'sat' ? u / up : u;
      return Math.sqrt(Math.max(0, Vov * Vov - 2 * uu * F));
    };
    const Qn = (u: number) => Math.min(1.3, Qv(u) / Qref);
    const Vch = (u: number) => (Vov > 0 ? (u > up ? VDS : Vov - Qv(u)) : u * VDS);
    const VFB = P.VT0 - b.tp - b.gam * Math.sqrt(b.tp), x = Vm.G - Vm.B - VFB;
    const psiF = x <= 0 ? 0 : ((-b.gam + Math.sqrt(b.gam * b.gam + 4 * x)) / 2) ** 2;
    const psi = (u: number) => Math.max(0, Math.min(psiF, b.tp + VSB + Vch(u)));
    const xdg = (u: number) => Math.sqrt((2 * EPS_SI * psi(u)) / (Q * b.NA)) * 1e7;
    const Vbi = b.kT * Math.log((b.NA * 1e20) / (b.ni * b.ni));
    const xj = (v: number) => Math.sqrt((2 * EPS_SI * Math.max(0.02, Vbi + v - Vm.B)) / (Q * b.NA)) * 1e7;
    return {
      ...b, ...c, Vch, psi, swap, VGS, VDS, up, Qn, xdg, xjS: xj(Vm.S), xjD: xj(Vm.D), vgbm: Vm.G - Vm.B,
      Ids: swap ? -c.I : c.I, Iref: (b.beta * Qref * Qref) / 2, VFB,
    };
  }
  let M = model();

  /* ---------- geometria (unità di scena) ---------- */
  const NM = 1 / 220;
  type Geo = ReturnType<typeof geo>;
  function geo() {
    const Lc = Math.min(6.5, Math.max(1.4, 1.2 + P.L * 1.1)), Wz = Math.min(8, Math.max(1.8, 1.5 + P.W * 0.35));
    const Sw = 2.2, dj = 0.85, r = 0.5, s0 = -Lc / 2 - Sw, s1 = -Lc / 2, d0 = Lc / 2, d1 = Lc / 2 + Sw;
    return { Lc, Wz, Sw, dj, r, s0, s1, d0, d1, xmin: s0 - 0.8, xmax: d1 + 1.8, yb: -3.2, tv: 0.06 + P.tox * 0.006, gh: 0.45, zs: Wz / 2 + 0.8 };
  }
  let G: Geo = geo(), gkey = '';
  const wellD = (x: number, x0: number, x1: number, dj: number, r: number) => {
    if (x < x0 || x > x1) return 0;
    let a = 0;
    if (x < x0 + r) a = x0 + r - x; else if (x > x1 - r) a = x - (x1 - r); else return dj;
    return dj - r + Math.sqrt(Math.max(0, r * r - a * a));
  };
  const wellPoly = (x0: number, x1: number): Pt[] => {
    const a: Pt[] = [[x0, 0.003]], n = 36;
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; a.push([x, -wellD(x, x0, x1, G.dj, G.r)]); }
    a.push([x1, 0.003]);
    return a;
  };
  const ue = (x: number) => { const u = (x - G.s1) / G.Lc; return M.swap ? 1 - u : u; };
  function depF(x: number) {
    const eS = Math.min(2, M.xjS * NM), eD = Math.min(2, M.xjD * NM);
    let d = Math.max(wellD(x, G.s0 - eS, G.s1 + eS, G.dj + eS, G.r + eS), wellD(x, G.d0 - eD, G.d1 + eD, G.dj + eD, G.r + eD));
    if (x >= G.s1 && x <= G.d0) d = Math.max(d, Math.min(2.2, M.xdg(ue(x)) * NM));
    return Math.min(d, -G.yb - 0.05);
  }
  const chT = (x: number) => (x < G.s1 - 0.03 || x > G.d0 + 0.03 ? 0 : 0.3 * M.Qn(Math.min(1, Math.max(0, ue(x)))));
  function regions(f: (x: number) => number, x0: number, x1: number, n: number): Pt[][] {
    const out: Pt[][] = [];
    let cur: Pt[] | null = null;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, d = f(x);
      if (d > 0.004) (cur = cur || []).push([x, -d]);
      else if (cur) { out.push(cur); cur = null; }
    }
    if (cur) out.push(cur);
    return out.map((b) => [[b[0][0], 0], ...b, [b[b.length - 1][0], 0]] as Pt[]);
  }
  const inWell = (x: number, y: number, m = 0) =>
    (-y < wellD(x, G.s0, G.s1, G.dj, G.r) + m && x >= G.s0 && x <= G.s1) || (-y < wellD(x, G.d0, G.d1, G.dj, G.r) + m && x >= G.d0 && x <= G.d1);

  /* ---------- portatori ---------- */
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const NE = 170, eu = new Float32Array(NE), ew = new Float32Array(NE), ed = new Float32Array(NE);
  for (let i = 0; i < NE; i++) { eu[i] = rnd(); ew[i] = rnd(); ed[i] = rnd(); }
  let WE: { x: number; y: number; w: number }[] = [], HB: { x: number; y0: number; w: number; ph: number }[] = [], nVis = 0;
  function genCarriers() {
    seed = 11; WE = []; HB = [];
    for (const [x0, x1] of [[G.s0, G.s1], [G.d0, G.d1]])
      for (let i = 0; i < 120; i++) {
        const x = x0 + 0.06 + rnd() * (x1 - x0 - 0.12), d = wellD(x, x0, x1, G.dj, G.r) - 0.07;
        WE.push({ x, y: -(0.04 + rnd() * Math.max(0, d - 0.04)), w: rnd() });
      }
    let k = 0;
    while (HB.length < 200 && k++ < 5000) {
      const x = G.xmin + 0.1 + rnd() * (G.xmax - G.xmin - 0.2), y = G.yb + 0.1 + rnd() * (-G.yb - 0.16);
      if (!inWell(x, y, 0.08)) HB.push({ x, y0: y, w: rnd(), ph: rnd() * 6.28 });
    }
  }
  const EP = new Float32Array(NE * 2), HP = new Float32Array(400);
  function stepCarriers(dt: number, t: number) {
    if (M.reg === 'off') nVis = 0;
    else {
      const In = M.I / M.Iref;
      nVis = Math.round(NE * Math.min(1, 0.15 + M.Qn(0) / 0.9));
      for (let i = 0; i < NE; i++) {
        const qn = M.Qn(Math.min(eu[i], 1));
        // velocità inversamente proporzionale alla carica locale: la corrente è la stessa in ogni punto
        let v = In < 1e-4 ? 0 : (0.28 * In) / Math.max(qn, 0.05);
        v = Math.min(v, 3);
        eu[i] += v * dt + (Math.random() - 0.5) * 0.004;
        if (eu[i] > 1) { eu[i] -= 1; ew[i] = Math.random(); ed[i] = Math.random(); }
        if (eu[i] < 0) eu[i] = 0;
      }
    }
    for (let i = 0; i < NE; i++) {
      const x = M.swap ? G.d0 - eu[i] * G.Lc : G.s1 + eu[i] * G.Lc, th = chT(x);
      EP[i * 2] = x;
      EP[i * 2 + 1] = th > 0.03 ? -(0.015 + ed[i] * (th - 0.03)) : -0.015;
    }
    for (let i = 0; i < HB.length; i++) {
      const h = HB[i], x = h.x + Math.sin(t * 0.7 + h.ph) * 0.03;
      HP[i * 2] = x;
      HP[i * 2 + 1] = Math.max(G.yb + 0.06, Math.min(h.y0 + Math.cos(t * 0.9 + h.ph) * 0.03, -depF(x) - 0.06));
    }
  }

  /* ---------- campo elettrico ---------- */
  let showE = true;
  const Eox = (u: number) => (M.vgbm - M.VFB - M.psi(u)) / (P.tox * 1e-7);
  type Vec = [number, number, number, number, number, string];
  function fieldVecs(): Vec[] {
    const g = G, m = M, out: Vec[] = [], nx = Math.max(3, Math.round(g.Lc * 1.6)), qe = (Q * m.NA) / EPS_SI;
    for (let i = 0; i < nx; i++) {
      const x = g.s1 + (g.Lc * (i + 0.5)) / nx, u = Math.min(1, Math.max(0, ue(x))), eo = Eox(u);
      if (Math.abs(eo) > 1e3) out.push([x, g.tv / 2, 0, eo > 0 ? -1 : 1, Math.abs(eo), 'ox']);
      const xdn = m.xdg(u), dv = Math.min(2.2, xdn * NM), tc = chT(x);
      if (dv > 0.15) for (const f of [0.2, 0.55, 0.85]) out.push([x, -(tc + f * (dv - tc)), 0, -1, qe * xdn * 1e-7 * (1 - f), 'dep']);
    }
    if (m.reg !== 'off' && m.VDS > 0.005) {
      const nl = Math.max(4, Math.round(g.Lc * 2.2)), Lcm = P.L * 1e-4;
      for (let i = 0; i < nl; i++) {
        const x = g.s1 + (g.Lc * (i + 0.5)) / nl, u = Math.min(0.995, Math.max(0.005, ue(x)));
        const a = Math.max(0, u - 0.01), b = Math.min(1, u + 0.01), E = (m.Vch(b) - m.Vch(a)) / (b - a) / Lcm;
        if (E > 1e3) out.push([x, -0.05, m.swap ? 1 : -1, 0, E, 'lat']);
      }
    }
    for (const [x0, x1, xj] of [[g.s0, g.s1, m.xjS], [g.d0, g.d1, m.xjD]]) {
      const ev = Math.min(2, xj * NM), Ej = qe * xj * 1e-7 * 0.55, poly = wellPoly(x0, x1);
      const pts: [number, number, number, number][] = [[x0, -(g.dj - g.r) / 2, -1, 0], [x1, -(g.dj - g.r) / 2, 1, 0]];
      for (let k = 3; k < poly.length - 3; k += 4) {
        const a = poly[k - 1], b = poly[k + 1], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
        pts.push([poly[k][0], poly[k][1], ty / l, -tx / l]);
      }
      for (const [px, py, nx2, ny2] of pts) {
        const x = px + nx2 * ev * 0.45, y = py + ny2 * ev * 0.45;
        if (x > g.s1 - 0.05 && x < g.d0 + 0.05 && y > -0.6) continue;
        if (x < g.xmin + 0.1 || x > g.xmax - 0.1 || y < g.yb + 0.1) continue;
        out.push([x, y, nx2, ny2, Ej, 'j']);
      }
    }
    if (PM) out.forEach((v) => { v[2] = -v[2]; v[3] = -v[3]; });
    return out;
  }

  /* ---------- 3D ---------- */
  const cv = $<HTMLCanvasElement>('cv'), sv = $<SVGSVGElement>('sv'), stage = $('stage');
  let st: Stage3D | null = null, dev: THREE.Group | null = null, dyn: THREE.Group | null = null;
  let cut = true, view: '3d' | 'v' | 'h' = '3d';
  const mat: Record<string, THREE.Material> = {};
  const spr: Record<string, THREE.Sprite> = {};
  const pts: Record<string, THREE.Points> = {};
  function init3D() {
    st = makeStage(cv);
    if (!st) return;
    Object.assign(mat, {
      sub: stdMat(PM ? 0xa9c0ef : 0xeaa2ab), pp: stdMat(PM ? 0x5f82d6 : 0xc96f7c), n: stdMat(PM ? 0xe05a6b : 0x3f6fe0, { roughness: 0.6 }),
      ox: stdMat(0xf3e9bf, { transparent: true, opacity: 0.8 }), gate: stdMat(0x7d848f, { metalness: 0.35, roughness: 0.45 }),
      met: stdMat(0xc9ced5, { metalness: 0.65, roughness: 0.3 }),
      dep: new THREE.MeshBasicMaterial({ color: PM ? 0xe2ebfd : 0xfde3e7 }), ch: new THREE.MeshBasicMaterial({ color: PM ? 0xa3122c : 0x1a36c8 }),
    });
    const ct = circleTex(), ht = holeTex();
    const carrierMat = (sz: number) => (PM ? pointsMat(sz, ht) : pointsMat(sz, ct, 0xffc928));
    pts.e = makePoints(NE, carrierMat(0.13));
    pts.w = makePoints(240, carrierMat(0.11));
    pts.h = makePoints(200, PM ? pointsMat(0.12, ct, 0xffc928) : pointsMat(0.12, ht));
    for (const k of ['S', 'G', 'D', 'B']) { spr[k] = makeLabel(); st.scene.add(spr[k]); }
  }
  function build3D() {
    if (!st) return;
    if (dev) { st.scene.remove(dev); dev.traverse((o: any) => { if (o.geometry && !o.isPoints && !o.isArrowHelper) o.geometry.dispose(); }); }
    dev = new THREE.Group();
    const g = G, zF = cut ? 0 : g.zs, zW = cut ? 0.02 : g.Wz / 2, zG = cut ? 0.015 : g.Wz / 2 + 0.5, gt = g.tv + g.gh;
    const add = (o: THREE.Object3D) => dev!.add(o);
    add(boxMesh(g.xmin, g.xmax, g.yb, 0, -g.zs, zF, mat.sub));
    add(boxMesh(g.xmax - 1.4, g.xmax - 0.4, -0.5, 0.004, -g.zs + 0.3, cut ? 0.01 : g.zs - 0.3, mat.pp));
    for (const [a, b] of [[g.s0, g.s1], [g.d0, g.d1]]) add(extrudeMesh(wellPoly(a, b), zW + g.Wz / 2, mat.n, -g.Wz / 2));
    add(boxMesh(g.s1 - 0.05, g.d0 + 0.05, 0.005, g.tv, -g.Wz / 2 - 0.5, zG, mat.ox));
    add(boxMesh(g.s1 - 0.05, g.d0 + 0.05, g.tv, gt, -g.Wz / 2 - 0.5, zG, mat.gate));
    const zc = cut ? -g.Wz / 4 - 0.1 : 0, cs = (g.s0 + g.s1) / 2, cd = (g.d0 + g.d1) / 2, cb = g.xmax - 0.9, zg = -g.Wz / 2 - 0.25;
    add(boxMesh(cs - 0.35, cs + 0.35, 0.003, 0.8, zc - 0.35, zc + 0.35, mat.met));
    add(boxMesh(cd - 0.35, cd + 0.35, 0.003, 0.8, zc - 0.35, zc + 0.35, mat.met));
    add(boxMesh(-0.3, 0.3, gt, gt + 0.5, zg - 0.25, zg + 0.25, mat.met));
    add(boxMesh(cb - 0.3, cb + 0.3, 0.003, 0.8, zc - 0.35, zc + 0.35, mat.met));
    spr.S.position.set(cs, 1.45, zc); spr.D.position.set(cd, 1.45, zc); spr.G.position.set(0, gt + 1.15, zg); spr.B.position.set(cb, 1.45, zc);
    dyn = new THREE.Group();
    add(dyn);
    for (const k in pts) { pts[k].visible = cut; add(pts[k]); }
    const wp = pts.w.geometry.attributes.position as THREE.BufferAttribute;
    WE.forEach((p, i) => wp.setXYZ(i, p.x, p.y, 0.05));
    wp.needsUpdate = true;
    st.scene.add(dev);
    upd3D();
    st.orb.tx = (g.xmin + g.xmax) / 2; st.orb.ty = -0.7;
    st.place();
  }
  function upd3D() {
    if (!st || !dyn) return;
    clearGroup(dyn);
    if (cut) {
      regions(depF, G.xmin, G.xmax, 240).forEach((p) => dyn!.add(shapeMesh(p, mat.dep, 0.008)));
      for (const [a, b] of [[G.s0, G.s1], [G.d0, G.d1]]) dyn.add(shapeMesh(wellPoly(a, b), mat.n, 0.024));
      regions(chT, G.s1 - 0.03, G.d0 + 0.03, 120).forEach((p) => dyn!.add(shapeMesh(p, mat.ch, 0.03)));
      if (showE) fieldVecs().forEach((v) => dyn!.add(fieldArrow(v[0], v[1], v[2], v[3], ((v[5] === 'ox' ? 16 : fieldLen(v[4])) / 34) * 0.75, 0.09)));
    }
    const role = (k: string) => (M.swap ? (k === 'S' ? S.roleS : S.roleD) : '');
    setLabel(spr.S, 'S  ' + fmt(V.S) + ' V', role('S'));
    setLabel(spr.D, 'D  ' + fmt(V.D) + ' V', role('D'));
    setLabel(spr.G, 'G  ' + fmt(V.G) + ' V');
    setLabel(spr.B, 'B  ' + fmt(V.B) + ' V');
  }
  function size3D() { if (st) st.resize(stage.clientWidth, stage.clientHeight, G.xmax - G.xmin); }
  function upd3DPts() {
    if (!st || !cut) return;
    const e = pts.e.geometry.attributes.position as THREE.BufferAttribute, h = pts.h.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < NE; i++) i < nVis ? e.setXYZ(i, EP[i * 2], EP[i * 2 + 1], 0.06) : e.setXYZ(i, 0, -50, 0);
    for (let i = 0; i < HB.length; i++) h.setXYZ(i, HP[i * 2], HP[i * 2 + 1], 0.05);
    e.needsUpdate = true; h.needsUpdate = true;
  }

  /* ---------- sezioni SVG ---------- */
  let svC: Record<string, SVGCircleElement[]> = {}, svMap: { X: (v: number) => number; Y: (v: number) => number } | null = null;
  const dotsMarkup = () =>
    `<g>${WE.map(() => `<circle r="2.4" fill="var(--e)" stroke="var(--es)" stroke-width="${PM ? 1.2 : 0}" class="we"/>`).join('')}${HB.map(() => `<circle r="2.6" fill="var(--h)" stroke="var(--hs)" stroke-width="${PM ? 0.6 : 1.2}" class="hb"/>`).join('')}${Array.from({ length: NE }, () => `<circle r="2.8" fill="var(--e)" stroke="var(--es)" stroke-width="${PM ? 1.2 : 0.6}" class="ec"/>`).join('')}</g>`;
  const grabDots = () => { svC = { we: [...sv.querySelectorAll<SVGCircleElement>('.we')], hb: [...sv.querySelectorAll<SVGCircleElement>('.hb')], ec: [...sv.querySelectorAll<SVGCircleElement>('.ec')] }; };
  function drawV() {
    const W = sv.clientWidth, H = sv.clientHeight, g = G, gt = g.tv + g.gh, top = gt + 1.25, mL = 14, mR = 14, mT = 50, mB = 14;
    const s = Math.min((W - mL - mR) / (g.xmax - g.xmin), (H - mT - mB) / (top - g.yb));
    const ox = (W - (g.xmax - g.xmin) * s) / 2 - g.xmin * s, oy = mT + top * s + ((H - mT - mB) - (top - g.yb) * s) / 2;
    const X = (x: number) => ox + x * s, Y = (y: number) => oy - y * s;
    svMap = { X, Y };
    let h = `<rect x="${X(g.xmin)}" y="${Y(0)}" width="${(g.xmax - g.xmin) * s}" height="${-g.yb * s}" fill="var(--p)"/>`;
    h += regions(depF, g.xmin, g.xmax, 300).map((p) => `<path d="${pathOf(p, X, Y)}" fill="var(--dep)"/>`).join('');
    let ions = '';
    for (let x = g.xmin + 0.16; x < g.xmax; x += 0.3)
      for (let y = -0.16; y > g.yb; y -= 0.3)
        if (-y < depF(x) - 0.05 && !inWell(x, y, 0.04)) ions += `M${(X(x) - 3).toFixed(1)},${Y(y).toFixed(1)}h6` + (PM ? 'm-3,-3v6' : '');
    h += `<path d="${ions}" stroke="${PM ? '#2c4c9e' : '#a24a57'}" stroke-width="1.6" opacity=".7"/>`;
    h += `<rect x="${X(g.xmax - 1.4)}" y="${Y(0)}" width="${s}" height="${0.5 * s}" fill="var(--pp)"/>`;
    for (const [a, b] of [[g.s0, g.s1], [g.d0, g.d1]]) h += `<path d="${pathOf(wellPoly(a, b), X, Y)}" fill="var(--n)"/>`;
    h += regions(chT, g.s1 - 0.03, g.d0 + 0.03, 200).map((p) => `<path d="${pathOf(p, X, Y)}" fill="var(--ch)"/>`).join('');
    h += `<rect x="${X(g.s1 - 0.05)}" y="${Y(g.tv)}" width="${(g.Lc + 0.1) * s}" height="${(g.tv - 0.005) * s}" fill="var(--ox)"/>`;
    h += `<rect x="${X(g.s1 - 0.05)}" y="${Y(gt)}" width="${(g.Lc + 0.1) * s}" height="${g.gh * s}" fill="var(--gate)"/>`;
    const vgb = M.vgbm, nq = Math.round(Math.min(1, Math.abs(vgb) / P.VDD) * Math.max(3, g.Lc * 3.2));
    for (let i = 0; i < nq; i++) {
      const x = X(g.s1 + (g.Lc * (i + 0.5)) / nq), y = Y(g.tv + 0.12);
      h += `<path d="M${x - 4},${y}h8${vgb > 0 !== PM ? `M${x},${y - 4}v8` : ''}" stroke="#fff" stroke-width="2"/>`;
    }
    const cs = (g.s0 + g.s1) / 2, cd = (g.d0 + g.d1) / 2, cb = g.xmax - 0.9;
    const ct = (x: number, y0: number, y1: number) => `<rect x="${X(x - 0.35)}" y="${Y(y1)}" width="${0.7 * s}" height="${(y1 - y0) * s}" fill="var(--met)"/>`;
    h += ct(cs, 0, 0.8) + ct(cd, 0, 0.8) + ct(cb, 0, 0.8) + `<rect x="${X(-0.3)}" y="${Y(gt + 0.5)}" width="${0.6 * s}" height="${0.5 * s}" fill="var(--met)"/>`;
    const role = (k: string) => (M.swap ? ` (${k === 'S' ? S.roleS : S.roleD})` : '');
    const term = (x: number, a: string, b: string) =>
      `<text x="${X(x)}" y="${Y(0.8) - 22}" text-anchor="middle" class="lbl" style="font-weight:600">${a}</text><text x="${X(x)}" y="${Y(0.8) - 7}" text-anchor="middle" class="lbl" style="fill:var(--mut)">${b}</text>`;
    h += term(cs, `S ${fmt(V.S)} V`, role('S')) + term(cd, `D ${fmt(V.D)} V`, role('D'));
    h += `<text x="${X(0)}" y="${Y(gt + 0.5) - 8}" text-anchor="middle" class="lbl" style="font-weight:600">G ${fmt(V.G)} V</text>`;
    h += `<text x="${X(cb)}" y="${Y(0.8) - 8}" text-anchor="middle" class="lbl" style="font-weight:600">B ${fmt(V.B)} V</text>`;
    const wl = (x: number) => `<text x="${X(x)}" y="${Y(-g.dj * 0.5) + 5}" text-anchor="middle" style="fill:#fff;font-weight:700;paint-order:stroke;stroke:var(--n);stroke-width:5px">${S.well}</text>`;
    h += wl(cs) + wl(cd);
    if (g.Lc * s > 70) h += `<text x="${X(0)}" y="${Y(g.tv + g.gh * 0.5) + 9}" text-anchor="middle" style="fill:#fff;font-weight:600">${S.secGate}</text>`;
    h += `<text x="${X(g.xmin + 0.25)}" y="${Y(g.yb + 0.25)}" class="lbl">${S.secSub}</text>`;
    h += dotsMarkup();
    if (M.reg !== 'off') {
      const dc = depF(0), ly = Y(-dc) + 20, lx = X(0);
      let txt = S.secChannel;
      if (M.reg === 'sat') {
        const xp = M.swap ? g.d0 - M.up * g.Lc : g.s1 + M.up * g.Lc;
        txt = S.secPinch;
        h += `<circle cx="${X(xp)}" cy="${Y(-0.02)}" r="6" fill="none" stroke="var(--acc)" stroke-width="2"/><path d="M${X(xp)},${Y(-0.02) + 6}L${lx},${ly - 13}" stroke="var(--acc)" stroke-width="1.5"/>`;
      }
      h += `<text x="${lx}" y="${ly}" text-anchor="middle" class="lbl" style="font-weight:600;fill:var(--acc)">${txt}</text>`;
    }
    if (showE) h += '<g>' + fieldVecs().map((v) => arrowSvg(X(v[0]), Y(v[1]), v[2], -v[3], v[5] === 'ox' ? 16 : fieldLen(v[4]), v[5] === 'ox' ? 2.6 : 1.8)).join('') + '</g>';
    sv.innerHTML = h;
    grabDots();
    WE.forEach((p, i) => { svC.we[i].setAttribute('cx', X(p.x).toFixed(1)); svC.we[i].setAttribute('cy', Y(p.y).toFixed(1)); });
  }
  function drawH() {
    const W = sv.clientWidth, H = sv.clientHeight, g = G, zs = g.zs, mL = 14, mR = 14, mT = 28, mB = 40;
    const s = Math.min((W - mL - mR) / (g.xmax - g.xmin), (H - mT - mB) / (2 * zs));
    const ox = (W - (g.xmax - g.xmin) * s) / 2 - g.xmin * s, oy = mT + (H - mT - mB) / 2;
    const X = (x: number) => ox + x * s, Z = (z: number) => oy - z * s;
    svMap = { X, Y: Z };
    const rc = (x0: number, x1: number, z0: number, z1: number, f: string, ex = '') =>
      `<rect x="${X(x0)}" y="${Z(z1)}" width="${(x1 - x0) * s}" height="${(z1 - z0) * s}" fill="${f}" ${ex}/>`;
    const eS = Math.min(2, M.xjS * NM), eD = Math.min(2, M.xjD * NM), w2 = g.Wz / 2, cid = uid + '-c';
    let h = `<defs><clipPath id="${cid}s"><rect x="${X(g.xmin)}" y="${Z(zs)}" width="${(g.xmax - g.xmin) * s}" height="${2 * zs * s}"/></clipPath></defs><g clip-path="url(#${cid}s)">` + rc(g.xmin, g.xmax, -zs, zs, 'var(--p)');
    h += rc(g.s0 - eS, g.s1 + eS, -w2 - eS, w2 + eS, 'var(--dep)', `rx="${eS * s}"`) + rc(g.d0 - eD, g.d1 + eD, -w2 - eD, w2 + eD, 'var(--dep)', `rx="${eD * s}"`);
    if (M.xdg(0.5) * NM > 0.01) h += rc(g.s1, g.d0, -w2, w2, 'var(--dep)');
    h += rc(g.xmax - 1.4, g.xmax - 0.4, -zs + 0.3, zs - 0.3, 'var(--pp)') + '</g>';
    h += rc(g.s0, g.s1, -w2, w2, 'var(--n)') + rc(g.d0, g.d1, -w2, w2, 'var(--n)');
    const stops = Array.from({ length: 21 }, (_, i) => {
      const qn = chT(g.s1 + (g.Lc * i) / 20) / 0.3;
      return `<stop offset="${i * 5}%" stop-color="var(--ch)" stop-opacity="${Math.min(1, qn * 1.1).toFixed(3)}"/>`;
    }).join('');
    h += `<defs><linearGradient id="${cid}g">${stops}</linearGradient></defs>` + rc(g.s1, g.d0, -w2, w2, `url(#${cid}g)`);
    h += rc(g.s1 - 0.05, g.d0 + 0.05, -w2 - 0.5, w2 + 0.5, 'none', 'stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="6 4"');
    const cs = (g.s0 + g.s1) / 2, cd = (g.d0 + g.d1) / 2, cb = g.xmax - 0.9;
    h += rc(cs - 0.35, cs + 0.35, -0.35, 0.35, 'var(--met)') + rc(cd - 0.35, cd + 0.35, -0.35, 0.35, 'var(--met)') + rc(cb - 0.3, cb + 0.3, -0.3, 0.3, 'var(--met)') + rc(-0.3, 0.3, -w2 - 0.5, -w2, 'var(--met)', 'opacity=".9"');
    h += `<text x="${X(cs)}" y="${Z(0) + 25}" text-anchor="middle" style="fill:#fff;font-weight:600">S</text><text x="${X(cd)}" y="${Z(0) + 25}" text-anchor="middle" style="fill:#fff;font-weight:600">D</text><text x="${X(cb)}" y="${Z(0) + 25}" text-anchor="middle" class="lbl" style="font-weight:600">B</text>`;
    h += `<text x="${X(0)}" y="${Z(w2 + 0.5) - 7}" text-anchor="middle" class="lbl">${S.secGateAbove}</text>`;
    const zl = -w2 - 0.4, xa = X(g.s1), xb = X(g.d0);
    h += `<path d="M${xa},${Z(zl)}H${xb}M${xa},${Z(zl) - 5}v10M${xb},${Z(zl) - 5}v10" stroke="var(--ink)" stroke-width="1.3"/><text x="${X(0)}" y="${Z(-zs) + 17}" text-anchor="middle" class="lbl">L = ${fmt(P.L, 2)} µm</text>`;
    const xw = X(g.s0 - 0.4);
    h += `<path d="M${xw},${Z(w2)}V${Z(-w2)}M${xw - 5},${Z(w2)}h10M${xw - 5},${Z(-w2)}h10" stroke="var(--ink)" stroke-width="1.3"/><text x="${xw - 8}" y="${Z(0)}" text-anchor="middle" class="lbl" transform="rotate(-90 ${xw - 8} ${Z(0)})">W = ${fmt(P.W, 1)} µm</text>`;
    h += dotsMarkup();
    if (showE) h += fieldSvgH(X, Z);
    sv.innerHTML = h;
    grabDots();
    WE.forEach((p, i) => { svC.we[i].setAttribute('cx', X(p.x).toFixed(1)); svC.we[i].setAttribute('cy', Z((p.w - 0.5) * g.Wz * 0.94).toFixed(1)); });
    HB.forEach((p, i) => {
      const c = svC.hb[i];
      if (p.y0 > -0.9) c.setAttribute('data-z', ((p.w - 0.5) * 2 * (zs - 0.1)).toFixed(3)); else c.setAttribute('visibility', 'hidden');
    });
  }
  function fieldSvgH(X: (v: number) => number, Z: (v: number) => number) {
    const g = G, m = M, w2 = g.Wz / 2, qe = (Q * m.NA) / EPS_SI;
    let h = '<g>';
    for (const v of fieldVecs().filter((v) => v[5] === 'lat')) for (const z of [-w2 / 2, w2 / 2]) h += arrowSvg(X(v[0]), Z(z), v[2], 0, fieldLen(v[4]), 1.8);
    const ds = m.xdg(0.5), Es = qe * ds * 1e-7, down = !PM;
    if (ds * NM > 0.05) {
      const r = Math.max(4, Math.min(9, fieldLen(Es) / 3.2)), nx = Math.max(2, Math.round(g.Lc * 1.2));
      for (let i = 0; i < nx; i++)
        for (const z of [-w2 * 0.85, 0, w2 * 0.85]) {
          const cx = X(g.s1 + (g.Lc * (i + 0.5)) / nx), cy = Z(z);
          h += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--fld)" stroke-width="1.6"/>` +
            (down
              ? `<path d="M${cx - r * 0.6},${cy - r * 0.6}L${cx + r * 0.6},${cy + r * 0.6}M${cx + r * 0.6},${cy - r * 0.6}L${cx - r * 0.6},${cy + r * 0.6}" stroke="var(--fld)" stroke-width="1.6"/>`
              : `<circle cx="${cx}" cy="${cy}" r="1.8" fill="var(--fld)"/>`);
        }
    }
    for (const [x0, x1, xj] of [[g.s0, g.s1, m.xjS], [g.d0, g.d1, m.xjD]]) {
      const ev = Math.min(2, xj * NM) * 0.45, L = fieldLen(qe * xj * 1e-7 * 0.55), sg = PM ? -1 : 1;
      const p: [number, number, number, number][] = [];
      for (let i = 0; i < 3; i++) { const z = -w2 + (g.Wz * (i + 0.5)) / 3; p.push([x0 - ev, z, -1, 0], [x1 + ev, z, 1, 0]); }
      for (let i = 0; i < 3; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / 3; p.push([x, w2 + ev, 0, 1], [x, -w2 - ev, 0, -1]); }
      for (const [x, z, dx, dz] of p) {
        if (x > g.s1 - 0.05 && x < g.d0 + 0.05 && Math.abs(z) < w2 + 0.05) continue;
        h += arrowSvg(X(x), Z(z), dx * sg, -dz * sg, L, 1.8);
      }
    }
    return h + '</g>';
  }
  const drawSec = () => { if (view === 'v') drawV(); else if (view === 'h') drawH(); };
  function updSec() {
    if (!svMap || !svC.ec) return;
    const { X, Y } = svMap;
    for (let i = 0; i < NE; i++) {
      const c = svC.ec[i];
      if (i >= nVis) { c.setAttribute('visibility', 'hidden'); continue; }
      c.setAttribute('visibility', 'visible');
      c.setAttribute('cx', X(EP[i * 2]).toFixed(1));
      c.setAttribute('cy', (view === 'v' ? Y(EP[i * 2 + 1]) : Y((ew[i] - 0.5) * G.Wz * 0.94)).toFixed(1));
    }
    for (let i = 0; i < HB.length; i++) {
      const c = svC.hb[i];
      if (view === 'v') { c.setAttribute('cx', X(HP[i * 2]).toFixed(1)); c.setAttribute('cy', Y(HP[i * 2 + 1]).toFixed(1)); }
      else {
        const z = c.getAttribute('data-z');
        if (z === null) continue;
        const x = HP[i * 2], w2 = G.Wz / 2;
        const inside = (x > G.s0 - 0.15 && x < G.d1 + 0.15 && Math.abs(+z) < w2 + 0.15) || (depF(x) > 0.02 && Math.abs(+z) < w2 + 0.3);
        c.setAttribute('visibility', inside ? 'hidden' : 'visible');
        c.setAttribute('cx', X(x).toFixed(1)); c.setAttribute('cy', Y(+z).toFixed(1));
      }
    }
  }

  /* ---------- controlli ---------- */
  const PSL = [
    { k: 'VDD', min: 1, max: 5, st: 0.1, f: (v: number) => fmt(v, 1) + ' V' },
    { k: 'VT0', min: 0.2, max: 1.5, st: 0.01, f: (v: number) => fmt(v) + ' V' },
    { k: 'NA', min: 15, max: 18, st: 0.05, f: (v: number) => fmtExp(v, 'cm⁻³') },
    { k: 'tox', min: 2, max: 50, st: 0.5, f: (v: number) => fmt(v, 1) + ' nm' },
    { k: 'mu', min: 100, max: 1400, st: 10, f: (v: number) => fmt(v, 0) + ' cm²/V·s' },
    { k: 'W', min: 0.5, max: 20, st: 0.1, f: (v: number) => fmt(v, 1) + ' µm' },
    { k: 'L', min: 0.18, max: 5, st: 0.01, f: (v: number) => fmt(v) + ' µm' },
    { k: 'lam', min: 0, max: 0.2, st: 0.005, f: (v: number) => fmt(v, 3) + ' V⁻¹' },
    { k: 'CL', min: 5, max: 500, st: 5, f: (v: number) => fmt(v, 0) + ' fF' },
    { k: 'T', min: 250, max: 400, st: 5, f: (v: number) => fmt(v, 0) + ' K' },
  ];
  $('vsl').innerHTML = S.volt.map((s) => sliderHTML(`${uid}-v${s.k}`, s.n, s.d)).join('');
  $('psl').innerHTML = PSL.map((s) => sliderHTML(`${uid}-p${s.k}`, S.params[s.k][0], S.params[s.k][1])).join('');
  const vRange = (k: string) => (k === 'B' ? (PM ? [P.VDD, P.VDD + 3] : [-3, 0]) : [0, P.VDD]);
  function syncSliders() {
    for (const s of S.volt) {
      const [a, b] = vRange(s.k);
      V[s.k] = Math.min(b, Math.max(a, V[s.k]));
      syncSlider(root, `${uid}-v${s.k}`, a, b, 0.01, V[s.k], fmt(V[s.k]) + ' V');
    }
    for (const s of PSL) syncSlider(root, `${uid}-p${s.k}`, s.min, s.max, s.st, P[s.k], s.f(P[s.k]));
  }
  S.volt.forEach((s) => root.querySelector(`#${uid}-v${s.k}`)!.addEventListener('input', (e) => { stopSim(); V[s.k] = +(e.target as HTMLInputElement).value; refresh(); }));
  PSL.forEach((s) => root.querySelector(`#${uid}-p${s.k}`)!.addEventListener('input', (e) => { stopSim(); P[s.k] = +(e.target as HTMLInputElement).value; refresh(); }));
  root.querySelectorAll<HTMLButtonElement>('[data-pre]').forEach((b) => b.addEventListener('click', () => {
    stopSim();
    const D = P.VDD, t = b.dataset.pre;
    const o: Record<string, number> =
      t === 'off' ? { G: 0, D: D * 0.6, S: 0, B: 0 }
        : t === 'lin' ? { G: D, D: Math.min(0.6, D * 0.15), S: 0, B: 0 }
          : t === 'sat' ? { G: Math.min(D, P.VT0 + 1.5), D, S: 0, B: 0 }
            : { G: D, D: 0, S: Math.min(1.5, D * 0.3), B: 0 };
    if (PM) for (const k in o) o[k] = D - o[k];
    Object.assign(V, o);
    refresh();
  }));
  $('rst').addEventListener('click', () => { stopSim(); Object.assign(P, DEF_P); Object.assign(V, DEF_V); refresh(); });
  const tabs = { '3d': $('t-3d'), v: $('t-v'), h: $('t-h') };
  function setView(v: '3d' | 'v' | 'h') {
    view = v;
    for (const k in tabs) tabs[k as keyof typeof tabs].setAttribute('aria-selected', String(k === v));
    const show3 = v === '3d' && !!st;
    cv.style.display = show3 ? 'block' : 'none';
    sv.style.display = show3 ? 'none' : 'block';
    $('cut').style.display = $('rv').style.display = v === '3d' ? '' : 'none';
    $('cap').textContent = st || v !== '3d' ? S.caps[v] : S.noGL;
    if (v !== '3d') drawSec();
    else if (!st) { view = 'v'; drawV(); }
  }
  for (const k in tabs) tabs[k as keyof typeof tabs].addEventListener('click', () => setView(k as '3d' | 'v' | 'h'));
  $('cut').addEventListener('click', () => { cut = !cut; $('cut').textContent = S.cutBtn(cut); build3D(); });
  $('fe').addEventListener('click', () => { showE = !showE; $('fe').textContent = S.fieldBtn(showE); upd3D(); drawSec(); });
  $('rv').addEventListener('click', () => st?.reset());

  /* ---------- simulazione interruttore ---------- */
  let sim: { one: boolean; t: number; Tend: number; b: Base } | null = null;
  let trace: { one: boolean; bad: boolean; pts: [number, number][]; Tend: number; done: boolean } | null = null;
  function startSim(one: boolean) {
    stopSim();
    V.G = PM ? 0 : P.VDD; V.B = PM ? P.VDD : 0; V.D = one ? P.VDD : 0; V.S = one ? 0 : P.VDD;
    const bad = PM ? !one : one, b = base(), Iref = (b.beta * Math.max(0.3, P.VDD - P.VT0) ** 2) / 2, tau = (P.CL * 1e-15 * P.VDD) / Iref;
    sim = { one, t: 0, Tend: tau * (bad ? 40 : 6), b };
    trace = { one, bad, pts: [[0, V.S]], Tend: sim.Tend, done: false };
    refresh();
  }
  function stopSim() { if (sim) { sim = null; if (trace) trace.done = true; drawTr(); } }
  function simStep(dt: number) {
    if (!sim || !trace) return;
    const n = 80, hs = ((sim.Tend / 4.5) * Math.min(dt, 0.05)) / n, C = P.CL * 1e-15;
    for (let i = 0; i < n; i++) {
      const m = mv(), I = ids(sim.b, m.G, m.D, m.S, m.B), ns = Math.min(P.VDD, Math.max(0, m.S + (I / C) * hs));
      V.S = PM ? P.VDD - ns : ns;
      sim.t += hs;
    }
    trace.pts.push([sim.t, V.S]);
    if (sim.t >= sim.Tend) { trace.done = true; sim = null; }
    refresh(true);
  }
  $('s1').addEventListener('click', () => startSim(true));
  $('s0').addEventListener('click', () => startSim(false));
  $('sx').addEventListener('click', stopSim);

  /* ---------- grafici ---------- */
  function drawIV() {
    const s = $<SVGSVGElement>('iv'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const m = { l: 58, r: W < 420 ? 14 : 70, t: 26, b: 34 }, b = base(), vsb = M.VSB, D = P.VDD;
    const vt = core(b, 0, 0, vsb).VT, list = [0.25, 0.5, 0.75, 1].map((f) => vt + f * (D - vt)).filter((v) => v <= D + 1e-9);
    const Ig = (vg: number, vd: number) => core(b, vg, vd, vsb).I;
    let Im = Math.max(Ig(D, D), M.I) * 1.08;
    if (Im < 1e-9) Im = 1e-6;
    const sc = Im < 1e-3 ? 1e6 : 1e3, un = Im < 1e-3 ? 'µA' : 'mA', ym = Im * sc, ys = niceStep(ym), ymax = Math.ceil(ym / ys) * ys;
    const A = axes(W, H, m, D, ymax, niceStep(D, 5), ys, `V_${S.sym.dsPlain} (V)`, `I_${PM ? 'SD' : 'D'} (${un})`, (v) => fmt(v, v % 1 ? 1 : 0), (v) => fmt(v, ys < 1 ? 1 : 0));
    const cur = (vg: number, stc: string, w: number, lab: string) => {
      let d = '';
      for (let i = 0; i <= 80; i++) { const vd = (D * i) / 80; d += (i ? 'L' : 'M') + A.X(vd).toFixed(1) + ',' + A.Y(Ig(vg, vd) * sc).toFixed(1); }
      const ye = A.Y(Ig(vg, D) * sc);
      return `<path d="${d}" fill="none" stroke="${stc}" stroke-width="${w}"/>` + (W >= 420 ? `<text x="${W - m.r + 6}" y="${ye + 4}" style="fill:${stc === 'var(--acc)' ? 'var(--acc)' : 'var(--mut)'}">${lab}</text>` : '');
    };
    let h = A.h;
    list.forEach((v) => { if (Math.abs(v - M.VGS) > 0.05) h += cur(v, 'color-mix(in srgb,var(--ink) 35%,transparent)', 1.4, fmt(v, 1) + ' V'); });
    let sl = '';
    for (let i = 0; i <= 60; i++) {
      const vo = (D * i) / 60, ii = (b.beta / 2) * vo * vo * (1 + P.lam * vo) * sc;
      if (ii > ymax) break;
      sl += (i ? 'L' : 'M') + A.X(vo).toFixed(1) + ',' + A.Y(ii).toFixed(1);
    }
    h += `<path d="${sl}" fill="none" stroke="var(--ink)" stroke-dasharray="5 4" stroke-width="1.2"/>`;
    if (M.VGS > vt) h += cur(M.VGS, 'var(--acc)', 3, `V_${S.sym.gsPlain} ${fmt(M.VGS, 1)}`);
    h += `<circle cx="${A.X(Math.min(M.VDS, D))}" cy="${A.Y(Math.min(M.I * sc, ymax))}" r="6" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/>`;
    s.innerHTML = h;
  }
  function vfinal() {
    const b = base();
    let v = P.VDD - P.VT0;
    for (let i = 0; i < 40; i++) v = P.VDD - (P.VT0 + b.gam * (Math.sqrt(b.tp + Math.max(0, v)) - Math.sqrt(b.tp)));
    v = Math.max(0, v);
    return PM ? P.VDD - v : v;
  }
  function drawTr() {
    const s = $<SVGSVGElement>('tr'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const m = { l: 48, r: 16, t: 26, b: 34 }, D = P.VDD;
    if (!trace) { s.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" style="fill:var(--mut)">${S.trEmpty}</text>`; return; }
    const tn = trace.Tend * 1e9, xs = niceStep(tn), xm = Math.ceil(tn / xs) * xs;
    const A = axes(W, H, m, xm, D, xs, niceStep(D, 5), S.axTime, S.axVout, (v) => fmt(v, xs < 1 ? (xs < 0.1 ? 2 : 1) : 0), (v) => fmt(v, v % 1 ? 1 : 0));
    let h = A.h;
    const vf = vfinal(), tgt = trace.one ? D : 0;
    if (trace.bad) {
      h += `<path d="M${m.l},${A.Y(vf)}H${W - m.r}" stroke="var(--warn)" stroke-dasharray="6 4" stroke-width="1.5"/><text x="${W - m.r}" y="${A.Y(vf) + (PM ? 18 : -7)}" text-anchor="end" class="lbl" style="fill:var(--warn)">${PM ? '|V_T|' : 'V_DD − V_T'} = ${fmt(vf)} V</text>`;
      h += `<path d="M${m.l},${A.Y(tgt)}H${W - m.r}" stroke="var(--mut)" stroke-dasharray="2 4"/>`;
    }
    h += `<path d="${trace.pts.map((p, i) => (i ? 'L' : 'M') + A.X(p[0] * 1e9).toFixed(1) + ',' + A.Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="var(--acc)" stroke-width="3"/>`;
    s.innerHTML = h;
    const last = trace.pts[trace.pts.length - 1][1], b = base(), vsb = PM ? D - last : last;
    const vt = P.VT0 + b.gam * (Math.sqrt(b.tp + vsb) - Math.sqrt(b.tp));
    $('trc').innerHTML = S.transient({ one: trace.one, done: trace.done, last: fmt(last), VDD: fmt(D, 1), vt: fmt(vt) });
  }

  /* ---------- testi ---------- */
  const REGC: Record<string, string> = { off: 'var(--off)', lin: 'var(--ok)', sat: 'var(--warn)' };
  function texts() {
    const m = M, src = m.swap ? 'D' : 'S';
    $('bigI').textContent = fmtI(m.Ids);
    const bd = $('badge');
    bd.textContent = S.regions[m.reg];
    bd.style.background = REGC[m.reg];
    const kv: [string, string][] = [
      [S.sym.gs, fmt(m.VGS) + ' V'], [S.sym.ds, fmt(m.VDS) + ' V'], [S.sym.bs, fmt(m.VSB) + ' V'], [S.sym.vt, fmt(m.VT) + ' V'],
      ['V<sub>ov</sub> = ' + S.sym.gs + ' − ' + S.sym.vt, fmt(m.Vov) + ' V'], [S.actsSource, src + (m.swap ? S.swapped : '')],
    ];
    $('kv').innerHTML = kv.map((a) => `<div><span>${a[0]}</span><b>${a[1]}</b></div>`).join('');
    $('eh').textContent = S.regions[m.reg] + S.regionHead[m.reg];
    $('et').innerHTML = S.explain({
      swap: m.swap, VD: fmt(V.D), VS: fmt(V.S), VSB: m.VSB, VSBs: fmt(m.VSB), VT0s: fmt(P.VT0), VTs: fmt(m.VT), reg: m.reg,
      VGS: m.VGS, VGSs: fmt(m.VGS), VDS: m.VDS, VDSs: fmt(m.VDS), Vovs: fmt(m.Vov), diffs: fmt(m.VGS - m.VDS), Isub: fmtI(m.I),
    }).map((p) => `<p>${p}</p>`).join('');
    $('ef').innerHTML = S.formula(m.reg, fmt(m.beta * 1e6, 1), fmtI(m.I));
    const dv = [fmt(m.Cox * 1e7, 2) + ' fF/µm²', fmt(m.kp * 1e6, 1) + ' µA/V²', fmt(m.beta * 1e6, 1) + ' µA/V²', fmt(m.gam, 2) + ' V^½', fmt(m.tp, 2) + ' V', (PM ? '+' : '') + fmt(PM ? -m.VFB : m.VFB, 2) + ' V', fmt(m.xdg(0), 0) + ' nm', fmt(m.xjD, 0) + ' nm'];
    $('der').innerHTML = S.derived.map((a, i) => `<div>${a}<b>${dv[i]}</b></div>`).join('');
    // campi
    const qe = (Q * m.NA) / EPS_SI, eo = Eox(0.5), L = P.L * 1e-4;
    const rows = S.fields({
      eoxDown: eo > 0, Eox: fmtE(eo), Es: fmtE(qe * m.xdg(0.5) * 1e-7), reg: m.reg, hasI: m.reg !== 'off' && m.VDS > 0.005,
      lat: fmtE(m.VDS / L), latPinch: fmtE(m.Vov / (m.up * L)), latSat: fmtE((m.VDS - m.Vov) / Math.max(0.02, 1 - m.up) / L),
      Ej: fmtE(qe * m.xjD * 1e-7), Ejs: fmtE(qe * m.xjS * 1e-7),
    });
    $('ff').innerHTML = `<div class="sub">${S.fieldsTitle}</div>` + rows.map((a) => `<div class="frow"><span>${a[0]}<br><span class="sub">${a[2]}</span></span><b>${a[1]}</b></div>`).join('') + `<p class="sub" style="margin-top:10px">${S.fieldsNote}</p>`;
  }

  function refresh(fromSim = false) {
    const k = [P.W, P.L, P.tox].join();
    syncSliders();
    M = model();
    if (k !== gkey) { gkey = k; G = geo(); genCarriers(); build3D(); size3D(); } else upd3D();
    texts();
    drawSec();
    drawIV();
    if (!fromSim || !sim) drawTr(); else if (trace && trace.pts.length % 4 === 0) drawTr();
    saveState(KEY, [P, V]);
  }

  /* ---------- avvio ---------- */
  init3D();
  gkey = [P.W, P.L, P.tox].join();
  G = geo(); genCarriers(); M = model();
  if (st) { build3D(); size3D(); st.orb.rad = st.orb.base; st.place(); }
  syncSliders(); texts(); setView(st ? '3d' : 'v'); drawIV(); drawTr();
  const ro = new ResizeObserver(() => { size3D(); drawSec(); drawIV(); drawTr(); });
  ro.observe(stage); ro.observe($('iv')); ro.observe($('tr'));
  const vis = whenVisible(root);
  let last = performance.now(), t0 = 0;
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (vis.visible) {
      t0 += dt;
      if (sim) simStep(dt);
      stepCarriers(dt, t0);
      if (view === '3d' && st) { upd3DPts(); st.renderer.render(st.scene, st.cam); } else updSec();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
