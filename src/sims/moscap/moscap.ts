import * as THREE from 'three';
import type { Lang } from '../../i18n';
import { makeFormat, sup } from '../core/format';
import { Q, EPS_SI, EPS_OX, thermalVoltage, intrinsic } from '../core/physics';
import { arrowSvg, fieldLen, niceStep, pathOf, type Pt } from '../core/svg';
import {
  boxMesh, circleTex, clearGroup, fieldArrow, holeTex, makeLabel, makePoints, makeStage, pointsMat, setLabel,
  shapeMesh, stdMat, type Stage3D,
} from '../core/three-kit';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { moscapStrings } from './strings';

/** Simulatore del condensatore MOS (gate / ossido / substrato p). Soluzione esatta di Poisson 1D. */
export function initMoscap(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = moscapStrings(lang);
  const { fmt, fmtE, fmtExp } = makeFormat(lang);
  const $ = <E extends Element = HTMLElement>(r: string) => root.querySelector(`[data-r="${r}"]`) as E;
  const uid = root.id;

  const DEF_P = { NA: 17, tox: 10, VFB: -0.95, T: 300, a: 100, hf: 0 };
  const DEF_V = { G: 2, B: 0 };
  const P: Record<string, number> = { ...DEF_P };
  const V: Record<string, number> = { ...DEF_V };
  const KEY = 'de-moscap';
  loadState(KEY, [P, V]);

  /* ---------- fisica ---------- */
  type Base = ReturnType<typeof base>;
  function base() {
    const kT = thermalVoltage(P.T), NA = 10 ** P.NA, ni = intrinsic(P.T);
    const phiF = kT * Math.log(NA / ni), Cox = EPS_OX / (P.tox * 1e-7), A = Math.sqrt(2 * EPS_SI * Q * NA * kT), r = (ni / NA) ** 2;
    const VT = P.VFB + 2 * phiF + Math.sqrt(2 * Q * EPS_SI * NA * 2 * phiF) / Cox;
    return { kT, NA, ni, phiF, Cox, A, r, VT };
  }
  /** Cariche nel silicio [C/cm²] in funzione del piegamento delle bande ψs. */
  function charges(b: Base, psi: number) {
    const u = psi / b.kT, maj = Math.max(0, Math.exp(-u) + u - 1), min = b.r * Math.max(0, Math.exp(u) - u - 1);
    const Qs = -Math.sign(psi) * b.A * Math.sqrt(maj + min);
    if (psi <= 0) return { Qs, Qp: Qs, Qd: 0, Qn: 0 };
    const Qd = -b.A * Math.sqrt(maj);
    return { Qs, Qp: 0, Qd, Qn: Qs - Qd };
  }
  /** Risolve V_GB = V_FB + ψs − Qs/Cox per bisezione. */
  function solve(b: Base, vgb: number) {
    let lo = -0.8, hi = 2 * b.phiF + 1.0;
    for (let i = 0; i < 70; i++) {
      const m = (lo + hi) / 2, v = P.VFB + m - charges(b, m).Qs / b.Cox;
      if (v > vgb) hi = m; else lo = m;
    }
    return (lo + hi) / 2;
  }
  function capAt(b: Base, psi: number, hf: number) {
    const h = 1e-4, c1 = charges(b, psi - h), c2 = charges(b, psi + h);
    const Cs = hf && psi > 0 ? -(c2.Qd - c1.Qd) / (2 * h) : -(c2.Qs - c1.Qs) / (2 * h);
    return Cs <= 0 ? b.Cox : (b.Cox * Cs) / (b.Cox + Cs);
  }
  function model() {
    const b = base(), vgb = V.G - V.B, psi = solve(b, vgb), c = charges(b, psi), C = capAt(b, psi, P.hf), xd = (-c.Qd / (Q * b.NA)) * 1e7;
    const reg = psi < -1.5 * b.kT ? 'acc' : psi < 1.5 * b.kT ? 'fb' : psi < b.phiF ? 'dep' : psi < 2 * b.phiF ? 'wi' : 'si';
    const xdmax = Math.sqrt((2 * EPS_SI * 2 * b.phiF) / (Q * b.NA)) * 1e7, Cd = EPS_SI / (xdmax * 1e-7);
    return { ...b, ...c, vgb, psi, C, xd, reg, QG: -c.Qs, xdmax, Cmin: (b.Cox * Cd) / (b.Cox + Cd) };
  }
  let M = model();

  /* ---------- geometria ---------- */
  const G = { x0: -4, x1: 4, zs: 3, yb: -3.2, gx: 2.6, gz: 2, tv: 0, gh: 0.5 };
  const NM = 1 / 320;
  const geoUpd = () => { G.tv = 0.06 + P.tox * 0.006; };
  geoUpd();
  const Qref = () => M.Cox * 3;
  const tAcc = () => Math.min(0.35, (0.28 * M.Qp) / Qref());
  const tInv = () => Math.min(0.35, (0.28 * -M.Qn) / Qref());
  const xdV = () => Math.min(-G.yb - 0.1, M.xd * NM);
  const roundDepth = (x: number, d: number, x0: number, x1: number) => {
    const r = Math.min(d, 0.45);
    let k = 0;
    if (x < x0 + r) k = x0 + r - x; else if (x > x1 - r) k = x - (x1 - r);
    return d - r + Math.sqrt(Math.max(0, r * r - k * k));
  };
  function slab(d: number, x0: number, x1: number): Pt[] | null {
    if (d < 0.004) return null;
    const a: Pt[] = [[x0, 0]], n = 40;
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; a.push([x, -roundDepth(x, d, x0, x1)]); }
    a.push([x1, 0]);
    return a;
  }
  const depAt = (x: number) => { const d = xdV(); return x < -G.gx || x > G.gx || d < 0.004 ? 0 : roundDepth(x, d, -G.gx, G.gx); };

  /* ---------- portatori ---------- */
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const HB: { x: number; y0: number; z: number; ph: number }[] = [], AC: { x: number; d: number; z: number; ph: number }[] = [], IN: typeof AC = [];
  for (let i = 0; i < 220; i++) HB.push({ x: G.x0 + 0.1 + rnd() * (G.x1 - G.x0 - 0.2), y0: G.yb + 0.1 + rnd() * (-G.yb - 0.15), z: (rnd() - 0.5) * 2 * (G.zs - 0.1), ph: rnd() * 6.28 });
  for (let i = 0; i < 160; i++) {
    AC.push({ x: -G.gx + 0.05 + rnd() * (2 * G.gx - 0.1), d: rnd(), z: (rnd() - 0.5) * 2 * (G.gz - 0.05), ph: rnd() * 6.28 });
    IN.push({ x: -G.gx + 0.05 + rnd() * (2 * G.gx - 0.1), d: rnd(), z: (rnd() - 0.5) * 2 * (G.gz - 0.05), ph: rnd() * 6.28 });
  }
  const HP = new Float32Array(440), AP = new Float32Array(320), IP = new Float32Array(320);
  let nA = 0, nI = 0;
  function stepCarriers(t: number) {
    nA = Math.round(160 * Math.min(1, (M.Qp / Qref()) * 1.6));
    nI = Math.round(160 * Math.min(1, (-M.Qn / Qref()) * 1.6));
    const ta = tAcc(), ti = tInv();
    for (let i = 0; i < HB.length; i++) {
      const h = HB[i], x = h.x + Math.sin(t * 0.7 + h.ph) * 0.03;
      HP[i * 2] = x;
      HP[i * 2 + 1] = Math.max(G.yb + 0.06, Math.min(h.y0 + Math.cos(t * 0.9 + h.ph) * 0.03, -depAt(x) - 0.06));
    }
    for (let i = 0; i < 160; i++) {
      const a = AC[i], w = IN[i];
      AP[i * 2] = a.x + Math.sin(t + a.ph) * 0.03; AP[i * 2 + 1] = -(0.015 + a.d * Math.max(0, ta - 0.03));
      IP[i * 2] = w.x + Math.sin(t * 1.1 + w.ph) * 0.03; IP[i * 2 + 1] = -(0.015 + w.d * Math.max(0, ti - 0.03));
    }
  }

  /* ---------- campo elettrico ---------- */
  let showE = true;
  const fieldInfo = () => {
    const Eox = M.QG / EPS_OX, Es = M.QG / EPS_SI, Ed0 = (Q * M.NA * M.xd * 1e-7) / EPS_SI, LD = Math.sqrt((EPS_SI * M.kT) / (Q * M.NA)) * 1e7;
    return { Eox, Es, Ed0, LD };
  };
  type Vec = [number, number, number, number, number, string];
  function fieldVecs(): Vec[] {
    const out: Vec[] = [], f = fieldInfo(), n = 7;
    for (let i = 0; i < n; i++) {
      const x = -G.gx + (2 * G.gx * (i + 0.5)) / n;
      if (Math.abs(f.Eox) > 1e3) out.push([x, G.tv / 2, 0, f.Eox > 0 ? -1 : 1, f.Eox, 'ox']);
      if (M.reg === 'acc') { const t = tAcc(); if (t > 0.02) out.push([x, -t / 2, 0, 1, f.Es, 's']); }
      else {
        const ti = tInv(), dv = xdV();
        if (ti > 0.03) out.push([x, -ti / 2, 0, -1, f.Es, 's']);
        if (dv > 0.15) for (const k of [0.25, 0.6, 0.88]) out.push([x + (k === 0.6 ? 0.12 : 0), -(ti + k * (dv - ti)), 0, -1, f.Ed0 * (1 - k), 'd']);
      }
    }
    return out;
  }

  /* ---------- 3D ---------- */
  const cv = $<HTMLCanvasElement>('cv'), sv = $<SVGSVGElement>('sv'), stage = $('stage');
  let st: Stage3D | null = null, dev: THREE.Group | null = null, dyn: THREE.Group | null = null, cut = true, view: '3d' | 'v' | 'h' = '3d';
  const mat: Record<string, THREE.Material> = {}, spr: Record<string, THREE.Sprite> = {}, pts: Record<string, THREE.Points> = {};
  let sweep: { t: number } | null = null;
  function init3D() {
    st = makeStage(cv);
    if (!st) return;
    Object.assign(mat, {
      sub: stdMat(0xeaa2ab), ox: stdMat(0xf3e9bf, { transparent: true, opacity: 0.8 }), gate: stdMat(0x7d848f, { metalness: 0.35, roughness: 0.45 }),
      met: stdMat(0xc9ced5, { metalness: 0.65, roughness: 0.3 }), dep: new THREE.MeshBasicMaterial({ color: 0xfde3e7 }),
      acc: new THREE.MeshBasicMaterial({ color: 0xc94a5c }), inv: new THREE.MeshBasicMaterial({ color: 0x1a36c8 }),
    });
    const ct = circleTex(), ht = holeTex();
    pts.h = makePoints(220, pointsMat(0.12, ht));
    pts.a = makePoints(160, pointsMat(0.12, ht));
    pts.i = makePoints(160, pointsMat(0.13, ct, 0xffc928));
    for (const k of ['G', 'B']) { spr[k] = makeLabel(); st.scene.add(spr[k]); }
  }
  function build3D() {
    if (!st) return;
    if (dev) { st.scene.remove(dev); dev.traverse((o: any) => { if (o.geometry && !o.isPoints && !o.isArrowHelper) o.geometry.dispose(); }); }
    dev = new THREE.Group();
    const g = G, zF = cut ? 0 : g.zs, zG = cut ? 0.015 : g.gz, zO = cut ? 0.015 : g.gz + 0.3, gt = g.tv + g.gh;
    dev.add(boxMesh(g.x0, g.x1, g.yb, 0, -g.zs, zF, mat.sub));
    dev.add(boxMesh(g.x0, g.x1, g.yb - 0.25, g.yb, -g.zs, zF, mat.met));
    dev.add(boxMesh(-g.gx - 0.3, g.gx + 0.3, 0.005, g.tv, -g.gz - 0.3, zO, mat.ox));
    dev.add(boxMesh(-g.gx, g.gx, g.tv, gt, -g.gz, zG, mat.gate));
    const zc = cut ? -g.gz / 2 : 0;
    dev.add(boxMesh(-0.35, 0.35, gt, gt + 0.5, zc - 0.35, zc + 0.35, mat.met));
    spr.G.position.set(0, gt + 1.2, zc);
    spr.B.position.set(g.x1 - 1, g.yb - 0.8, cut ? -0.5 : g.zs * 0.5);
    dyn = new THREE.Group();
    dev.add(dyn);
    for (const k in pts) { pts[k].visible = cut; dev.add(pts[k]); }
    st.scene.add(dev);
    upd3D();
    st.orb.tx = 0; st.orb.ty = -1.1;
    st.place();
  }
  function upd3D() {
    if (!st || !dyn) return;
    clearGroup(dyn);
    if (cut) {
      const d = slab(xdV(), -G.gx, G.gx), a = slab(tAcc(), -G.gx, G.gx), i = slab(tInv(), -G.gx, G.gx);
      if (d) dyn.add(shapeMesh(d, mat.dep, 0.01));
      if (a) dyn.add(shapeMesh(a, mat.acc, 0.02));
      if (i) dyn.add(shapeMesh(i, mat.inv, 0.03));
      if (showE) fieldVecs().forEach((v) => dyn!.add(fieldArrow(v[0], v[1], v[2], v[3], ((v[5] === 'ox' ? 16 : fieldLen(v[4])) / 34) * 0.75, 0.09)));
    }
    setLabel(spr.G, 'G  ' + fmt(V.G) + ' V');
    setLabel(spr.B, 'B  ' + fmt(V.B) + ' V');
  }
  function upd3DPts() {
    if (!st || !cut) return;
    const h = pts.h.geometry.attributes.position as THREE.BufferAttribute, a = pts.a.geometry.attributes.position as THREE.BufferAttribute, i = pts.i.geometry.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < 220; k++) h.setXYZ(k, HP[k * 2], HP[k * 2 + 1], 0.05);
    for (let k = 0; k < 160; k++) { a.setXYZ(k, AP[k * 2], k < nA ? AP[k * 2 + 1] : -50, 0.06); i.setXYZ(k, IP[k * 2], k < nI ? IP[k * 2 + 1] : -50, 0.06); }
    h.needsUpdate = a.needsUpdate = i.needsUpdate = true;
  }
  const size3D = () => { if (st) st.resize(stage.clientWidth, stage.clientHeight, 8); };

  /* ---------- sezioni SVG ---------- */
  let svC: Record<string, SVGCircleElement[]> = {}, svMap: { X: (v: number) => number; Y: (v: number) => number } | null = null;
  const dots = (n: number, cls: string, f: string, s: string) => Array.from({ length: n }, () => `<circle r="2.7" fill="${f}" stroke="${s}" stroke-width="1.2" class="${cls}"/>`).join('');
  const dotsAll = () => `<g>${dots(220, 'hb', '#fff', '#b03a48')}${dots(160, 'ac', '#fff', '#b03a48')}${dots(160, 'in', 'var(--e)', '#6a4b00')}</g>`;
  const grab = () => { svC = { hb: [...sv.querySelectorAll<SVGCircleElement>('.hb')], ac: [...sv.querySelectorAll<SVGCircleElement>('.ac')], in: [...sv.querySelectorAll<SVGCircleElement>('.in')] }; };
  function drawV() {
    const W = sv.clientWidth, H = sv.clientHeight, g = G, gt = g.tv + g.gh, top = gt + 1.1, bot = g.yb - 0.3, mT = 24, mB = 24;
    const s = Math.min((W - 28) / (g.x1 - g.x0), (H - mT - mB) / (top - bot)), ox = W / 2, oy = mT + top * s + ((H - mT - mB) - (top - bot) * s) / 2;
    const X = (x: number) => ox + x * s, Y = (y: number) => oy - y * s;
    svMap = { X, Y };
    let h = `<rect x="${X(g.x0)}" y="${Y(0)}" width="${(g.x1 - g.x0) * s}" height="${-g.yb * s}" fill="var(--p)"/><rect x="${X(g.x0)}" y="${Y(g.yb)}" width="${(g.x1 - g.x0) * s}" height="${0.25 * s}" fill="var(--met)"/>`;
    const d = slab(xdV(), -g.gx, g.gx), a = slab(tAcc(), -g.gx, g.gx), i = slab(tInv(), -g.gx, g.gx);
    if (d) {
      h += `<path d="${pathOf(d, X, Y)}" fill="var(--dep)"/>`;
      let io = '';
      for (let x = -g.gx + 0.15; x < g.gx; x += 0.3) for (let y = -0.18; y > g.yb; y -= 0.3) if (-y < depAt(x) - 0.06 && -y > tInv() + 0.04) io += `M${(X(x) - 3).toFixed(1)},${Y(y).toFixed(1)}h6`;
      h += `<path d="${io}" stroke="#a24a57" stroke-width="1.6" opacity=".75"/>`;
    }
    if (a) h += `<path d="${pathOf(a, X, Y)}" fill="var(--acl)"/>`;
    if (i) h += `<path d="${pathOf(i, X, Y)}" fill="var(--ch)"/>`;
    h += `<rect x="${X(-g.gx - 0.3)}" y="${Y(g.tv)}" width="${(2 * g.gx + 0.6) * s}" height="${(g.tv - 0.005) * s}" fill="var(--ox)"/><rect x="${X(-g.gx)}" y="${Y(gt)}" width="${2 * g.gx * s}" height="${g.gh * s}" fill="var(--gate)"/><rect x="${X(-0.35)}" y="${Y(gt + 0.5)}" width="${0.7 * s}" height="${0.5 * s}" fill="var(--met)"/>`;
    const nq = Math.round(Math.min(1, Math.abs(M.QG) / (M.Cox * 5)) * 16), pos = M.QG > 0;
    for (let k = 0; k < nq; k++) {
      const x = X(-g.gx + (2 * g.gx * (k + 0.5)) / nq), y = Y(g.tv + 0.13);
      h += `<path d="M${x - 4},${y}h8${pos ? `M${x},${y - 4}v8` : ''}" stroke="#fff" stroke-width="2"/>`;
    }
    h += `<text x="${X(0)}" y="${Y(gt + 0.5) - 8}" text-anchor="middle" class="lbl" style="font-weight:600">G ${fmt(V.G)} V</text><text x="${X(g.x1) - 6}" y="${Y(g.yb) - 8}" text-anchor="end" class="lbl" style="font-weight:600">B ${fmt(V.B)} V</text>`;
    if (2 * g.gx * s > 90) h += `<text x="${X(0)}" y="${Y(g.tv + g.gh * 0.5) + 9}" text-anchor="middle" style="fill:#fff;font-weight:600">gate</text>`;
    h += `<text x="${X(g.x0) + 6}" y="${Y(g.yb) - 8}" class="lbl">${S.secSub}</text>`;
    h += dotsAll();
    if (showE) h += '<g>' + fieldVecs().map((v) => arrowSvg(X(v[0]), Y(v[1]), v[2], -v[3], v[5] === 'ox' ? 16 : fieldLen(v[4]), v[5] === 'ox' ? 2.6 : 1.8)).join('') + '</g>';
    const ly = Y(-Math.max(xdV(), tAcc(), tInv())) + 22;
    h += `<text x="${X(0)}" y="${Math.min(ly, Y(g.yb) - 30)}" text-anchor="middle" class="lbl" style="font-weight:600;fill:var(--acc)">${S.secLabel[M.reg]}</text>`;
    if (xdV() > 0.05 && 2 * g.gx * s > 200) {
      const xx = X(g.gx) + 8, y0 = Y(0), y1 = Y(-xdV());
      h += `<path d="M${xx},${y0}V${y1}M${xx - 4},${y0}h8M${xx - 4},${y1}h8" stroke="var(--ink)" stroke-width="1.2"/><text x="${xx + 8}" y="${(y0 + y1) / 2 + 4}" class="lbl">x<tspan font-size="10" dy="3">d</tspan><tspan dy="-3"> = ${fmt(M.xd, 0)} nm</tspan></text>`;
    }
    sv.innerHTML = h;
    grab();
  }
  function drawH() {
    const W = sv.clientWidth, H = sv.clientHeight, g = G, mT = 28, mB = 40;
    const s = Math.min((W - 28) / (g.x1 - g.x0), (H - mT - mB) / (2 * g.zs)), ox = W / 2, oy = mT + (H - mT - mB) / 2;
    const X = (x: number) => ox + x * s, Z = (z: number) => oy - z * s;
    svMap = { X, Y: Z };
    const rc = (x0: number, x1: number, z0: number, z1: number, f: string, ex = '') => `<rect x="${X(x0)}" y="${Z(z1)}" width="${(x1 - x0) * s}" height="${(z1 - z0) * s}" fill="${f}" ${ex}/>`;
    let h = rc(g.x0, g.x1, -g.zs, g.zs, 'var(--p)');
    const inv = M.reg === 'si' || M.reg === 'wi';
    const fill = M.reg === 'acc' ? 'var(--acl)' : inv ? 'var(--ch)' : M.reg === 'dep' ? 'var(--dep)' : 'var(--p)';
    const op = inv ? Math.min(1, 0.25 + tInv() / 0.3) : M.reg === 'acc' ? Math.min(1, 0.3 + tAcc() / 0.3) : 1;
    if (M.reg !== 'acc' && M.reg !== 'fb') h += rc(-g.gx, g.gx, -g.gz, g.gz, 'var(--dep)', `rx="${Math.min(xdV(), 0.45) * s}"`);
    h += rc(-g.gx, g.gx, -g.gz, g.gz, fill, `opacity="${op.toFixed(2)}"`);
    h += rc(-g.gx, g.gx, -g.gz, g.gz, 'none', 'stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="6 4"');
    h += `<text x="${X(0)}" y="${Z(g.gz) - 8}" text-anchor="middle" class="lbl">${S.secGateAbove}</text><text x="${X(0)}" y="${Z(-g.zs) + 20}" text-anchor="middle" class="lbl">${S.secSide(fmt(P.a, 0))}</text>`;
    h += dotsAll();
    if (showE && M.reg !== 'fb') {
      const f = fieldInfo(), r = Math.max(4, Math.min(10, fieldLen(f.Es) / 3)), down = f.Es > 0;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
        const cx = X(-g.gx + (2 * g.gx * (i + 0.5)) / 5), cy = Z(-g.gz + (2 * g.gz * (j + 0.5)) / 3);
        h += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--bg)" fill-opacity=".6" stroke="var(--fld)" stroke-width="1.8"/>` +
          (down ? `<path d="M${cx - r * 0.6},${cy - r * 0.6}L${cx + r * 0.6},${cy + r * 0.6}M${cx + r * 0.6},${cy - r * 0.6}L${cx - r * 0.6},${cy + r * 0.6}" stroke="var(--fld)" stroke-width="1.8"/>` : `<circle cx="${cx}" cy="${cy}" r="2" fill="var(--fld)"/>`);
      }
    }
    sv.innerHTML = h;
    grab();
  }
  const drawSec = () => { if (view === 'v') drawV(); else if (view === 'h') drawH(); };
  function updSec() {
    if (!svMap || !svC.hb) return;
    const { X, Y } = svMap, v = view === 'v';
    for (let k = 0; k < 220; k++) {
      const c = svC.hb[k], h = HB[k];
      if (v) { c.setAttribute('cx', X(HP[k * 2]).toFixed(1)); c.setAttribute('cy', Y(HP[k * 2 + 1]).toFixed(1)); c.setAttribute('visibility', 'visible'); }
      else {
        const under = Math.abs(h.x) < G.gx + 0.1 && Math.abs(h.z) < G.gz + 0.1;
        c.setAttribute('visibility', under || h.y0 < -1 ? 'hidden' : 'visible');
        c.setAttribute('cx', X(HP[k * 2]).toFixed(1)); c.setAttribute('cy', Y(h.z).toFixed(1));
      }
    }
    for (let k = 0; k < 160; k++) {
      const a = svC.ac[k], i = svC.in[k];
      a.setAttribute('visibility', k < nA ? 'visible' : 'hidden'); i.setAttribute('visibility', k < nI ? 'visible' : 'hidden');
      a.setAttribute('cx', X(AP[k * 2]).toFixed(1)); a.setAttribute('cy', (v ? Y(AP[k * 2 + 1]) : Y(AC[k].z)).toFixed(1));
      i.setAttribute('cx', X(IP[k * 2]).toFixed(1)); i.setAttribute('cy', (v ? Y(IP[k * 2 + 1]) : Y(IN[k].z)).toFixed(1));
    }
  }

  /* ---------- controlli ---------- */
  const PSL = [
    { k: 'NA', min: 15, max: 18, st: 0.05, f: (v: number) => fmtExp(v, 'cm⁻³') },
    { k: 'tox', min: 2, max: 50, st: 0.5, f: (v: number) => fmt(v, 1) + ' nm' },
    { k: 'VFB', min: -1.5, max: 0.5, st: 0.01, f: (v: number) => fmt(v) + ' V' },
    { k: 'T', min: 250, max: 400, st: 5, f: (v: number) => fmt(v, 0) + ' K' },
    { k: 'a', min: 10, max: 500, st: 5, f: (v: number) => fmt(v, 0) + ' µm' },
  ];
  $('vsl').innerHTML = S.volt.map((s) => sliderHTML(`${uid}-v${s.k}`, s.n, s.d)).join('');
  $('psl').innerHTML = PSL.map((s) => sliderHTML(`${uid}-p${s.k}`, S.params[s.k][0], S.params[s.k][1])).join('');
  function syncSliders() {
    for (const s of S.volt) { V[s.k] = Math.min(s.r[1], Math.max(s.r[0], V[s.k])); syncSlider(root, `${uid}-v${s.k}`, s.r[0], s.r[1], 0.01, V[s.k], fmt(V[s.k]) + ' V'); }
    for (const s of PSL) syncSlider(root, `${uid}-p${s.k}`, s.min, s.max, s.st, P[s.k], s.f(P[s.k]));
    $('fL').classList.toggle('pri', !P.hf); $('fH').classList.toggle('pri', !!P.hf);
  }
  S.volt.forEach((s) => root.querySelector(`#${uid}-v${s.k}`)!.addEventListener('input', (e) => { sweep = null; V[s.k] = +(e.target as HTMLInputElement).value; refresh(); }));
  PSL.forEach((s) => root.querySelector(`#${uid}-p${s.k}`)!.addEventListener('input', (e) => { P[s.k] = +(e.target as HTMLInputElement).value; refresh(); }));
  $('fL').addEventListener('click', () => { P.hf = 0; refresh(); });
  $('fH').addEventListener('click', () => { P.hf = 1; refresh(); });
  root.querySelectorAll<HTMLButtonElement>('[data-pre]').forEach((b) => b.addEventListener('click', () => {
    sweep = null;
    const bb = base(), t = b.dataset.pre;
    V.B = 0;
    V.G = t === 'acc' ? P.VFB - 1.5 : t === 'fb' ? P.VFB : t === 'dep' ? (P.VFB + bb.VT) / 2 : Math.min(5, bb.VT + 1.5);
    refresh();
  }));
  $('rst').addEventListener('click', () => { sweep = null; Object.assign(P, DEF_P); Object.assign(V, DEF_V); refresh(); });
  $('sw').addEventListener('click', () => { sweep = { t: 0 }; V.B = 0; });
  $('sx').addEventListener('click', () => { sweep = null; });
  const tabs = { '3d': $('t-3d'), v: $('t-v'), h: $('t-h') };
  function setView(v: '3d' | 'v' | 'h') {
    view = v;
    for (const k in tabs) tabs[k as keyof typeof tabs].setAttribute('aria-selected', String(k === v));
    const show3 = v === '3d' && !!st;
    cv.style.display = show3 ? 'block' : 'none';
    sv.style.display = show3 ? 'none' : 'block';
    $('cut').style.display = $('rv').style.display = v === '3d' ? '' : 'none';
    $('cap').textContent = st || v !== '3d' ? S.caps[v] : S.noGL;
    if (v !== '3d') drawSec(); else if (!st) { view = 'v'; drawV(); }
  }
  for (const k in tabs) tabs[k as keyof typeof tabs].addEventListener('click', () => setView(k as '3d' | 'v' | 'h'));
  $('cut').addEventListener('click', () => { cut = !cut; $('cut').textContent = S.cutBtn(cut); build3D(); });
  $('fe').addEventListener('click', () => { showE = !showE; $('fe').textContent = S.fieldBtn(showE); upd3D(); drawSec(); });
  $('rv').addEventListener('click', () => st?.reset());

  /* ---------- grafici ---------- */
  let cvCache: { L: Pt[]; Hf: Pt[] } | null = null, cvKey = '';
  function curves() {
    const k = [P.NA, P.tox, P.VFB, P.T].join();
    if (k === cvKey && cvCache) return cvCache;
    cvKey = k;
    const b = base(), L: Pt[] = [], Hf: Pt[] = [];
    for (let i = 0; i <= 180; i++) { const v = -4 + (9 * i) / 180, ps = solve(b, v); L.push([v, capAt(b, ps, 0) / b.Cox]); Hf.push([v, capAt(b, ps, 1) / b.Cox]); }
    return (cvCache = { L, Hf });
  }
  function drawCV() {
    const s = $<SVGSVGElement>('cvp'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const m = { l: 48, r: 16, t: 26, b: 36 };
    const X = (v: number) => m.l + ((v + 4) / 9) * (W - m.l - m.r), Y = (c: number) => H - m.b - (c / 1.05) * (H - m.t - m.b), { L, Hf } = curves();
    let h = '';
    for (let c = 0; c <= 1.0001; c += 0.2) h += `<path d="M${m.l},${Y(c)}H${W - m.r}" stroke="var(--line)"/><text x="${m.l - 8}" y="${Y(c) + 4}" text-anchor="end">${fmt(c, 1)}</text>`;
    for (let v = -4; v <= 5; v += W < 420 ? 2 : 1) h += `<text x="${X(v)}" y="${H - m.b + 18}" text-anchor="middle">${fmt(v, 0)}</text>`;
    h += `<path d="M${m.l},${m.t}V${H - m.b}H${W - m.r}" stroke="var(--ink)" fill="none"/><text x="${W - m.r}" y="${H - 6}" text-anchor="end" style="fill:var(--mut)">V_GB (V)</text><text x="${m.l}" y="${m.t - 8}" style="fill:var(--mut)">C / C_ox</text>`;
    for (const [v, t] of [[P.VFB, 'V_FB'], [M.VT, 'V_T']] as [number, string][])
      if (v > -4 && v < 5) h += `<path d="M${X(v)},${m.t}V${H - m.b}" stroke="var(--mut)" stroke-dasharray="3 4"/><text x="${X(v) + 4}" y="${m.t + 12}" style="fill:var(--mut)">${t}</text>`;
    const ln = (a: Pt[], stc: string, w: number, da = '') => `<path d="${a.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${stc}" stroke-width="${w}" ${da}/>`;
    const off = 'color-mix(in srgb,var(--ink) 40%,transparent)';
    h += ln(P.hf ? L : Hf, off, 1.6, 'stroke-dasharray="6 4"') + ln(P.hf ? Hf : L, 'var(--acc)', 3);
    const lL = L[L.length - 1], lH = Hf[Hf.length - 1];
    h += `<text x="${X(lL[0]) - 4}" y="${Y(lL[1]) + 16}" text-anchor="end" class="lbl" style="fill:${P.hf ? 'var(--mut)' : 'var(--acc)'}">${S.cvLow}</text><text x="${X(lH[0]) - 4}" y="${Y(lH[1]) - 8}" text-anchor="end" class="lbl" style="fill:${P.hf ? 'var(--acc)' : 'var(--mut)'}">${S.cvHigh}</text>`;
    if (M.vgb >= -4 && M.vgb <= 5) h += `<circle cx="${X(M.vgb)}" cy="${Y(M.C / M.Cox)}" r="6" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/>`;
    s.innerHTML = h;
  }
  function drawQ() {
    const rows: [string, number, string][] = [[S.qRows[0], M.QG, 'var(--gate)'], [S.qRows[1], M.Qp, 'var(--acl)'], [S.qRows[2], M.Qd, 'var(--dep)'], [S.qRows[3], M.Qn, 'var(--ch)']];
    const mx = Math.max(M.Cox * 5, ...rows.map((r) => Math.abs(r[1])));
    $('qb').innerHTML = rows.map((r) => {
      const w = (Math.abs(r[1]) / mx) * 50, neg = r[1] < 0;
      return `<div class="qrow"><div class="frow" style="margin:0"><span>${r[0]}</span><b>${r[1] > 0 ? '+' : ''}${fmt(r[1] * 1e6, 3)} µC/cm²</b></div><div class="qbar"><i class="qmid"></i><i class="qval" style="${neg ? 'right:50%' : 'left:50%'};width:${w.toFixed(2)}%;background:${r[2]}"></i></div></div>`;
    }).join('') + `<div class="sub">${S.qAxis}</div>`;
  }
  function drawEP() {
    const s = $<SVGSVGElement>('ep'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const m = { l: 58, r: 16, t: 26, b: 36 }, f = fieldInfo(), tox = P.tox;
    const dmax = Math.max(30, M.xdmax * 1.35, M.xd * 1.2), xmin = -tox;
    const ti = Math.max(0.8, Math.min(8, (1e7 * M.kT) / Math.max(Math.abs(f.Es), 1e3)));
    const Ef = (d: number) => {
      if (d < 0) return f.Eox;
      if (M.psi <= 0) return f.Es * Math.exp(-d / f.LD);
      if (d < ti && Math.abs(f.Es) > f.Ed0) return f.Ed0 + (f.Es - f.Ed0) * Math.exp((-3 * d) / ti);
      return M.xd > 0 ? Math.max(0, f.Ed0 * (1 - d / M.xd)) : 0;
    };
    const p: Pt[] = [];
    for (let i = 0; i <= 300; i++) { const d = xmin + ((dmax - xmin) * i) / 300; p.push([d, Ef(d)]); }
    p.splice(Math.round((300 * -xmin) / (dmax - xmin)) + 1, 0, [0, f.Eox], [0, Ef(0.001)]);
    const em = Math.max(1e4, ...p.map((q) => Math.abs(q[1]))) * 1.1, sc = em >= 1e6 ? 1e6 : 1e3, un = em >= 1e6 ? 'MV/cm' : 'kV/cm';
    const ys = niceStep(em / sc, 4), ym = Math.ceil(em / sc / ys) * ys, neg = p.some((q) => q[1] < 0), pos = p.some((q) => q[1] > 0);
    const lo = neg ? -ym : 0, hi = pos ? ym : neg ? 0 : ym;
    const X = (d: number) => m.l + ((d - xmin) / (dmax - xmin)) * (W - m.l - m.r), Y = (e: number) => H - m.b - ((e / sc - lo) / (hi - lo)) * (H - m.t - m.b);
    let h = `<rect x="${X(xmin)}" y="${m.t}" width="${X(0) - X(xmin)}" height="${H - m.t - m.b}" fill="var(--ox)" opacity=".7"/>`;
    for (let v = lo; v <= hi + 1e-9; v += ys) h += `<path d="M${m.l},${Y(v * sc)}H${W - m.r}" stroke="var(--line)"/><text x="${m.l - 8}" y="${Y(v * sc) + 4}" text-anchor="end">${fmt(v, ys < 1 ? 1 : 0)}</text>`;
    const xs = niceStep(dmax, W < 420 ? 3 : 6);
    for (let v = 0; v <= dmax; v += xs) h += `<text x="${X(v)}" y="${H - m.b + 18}" text-anchor="middle">${fmt(v, 0)}</text>`;
    h += `<path d="M${m.l},${Y(0)}H${W - m.r}" stroke="var(--ink)"/><text x="${W - m.r}" y="${H - 6}" text-anchor="end" style="fill:var(--mut)">${S.epX}</text><text x="${m.l}" y="${m.t - 8}" style="fill:var(--mut)">${S.epY(un)}</text><text x="${(X(xmin) + X(0)) / 2}" y="${m.t + 34}" text-anchor="middle" style="fill:var(--mut)">${S.epOx}</text>`;
    h += `<path d="${p.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join('')}" fill="none" stroke="var(--fld)" stroke-width="3"/>`;
    if (M.xd > 1 && X(M.xd) < W - m.r) h += `<path d="M${X(M.xd)},${m.t}V${H - m.b}" stroke="var(--mut)" stroke-dasharray="3 4"/><text x="${X(M.xd) + 4}" y="${m.t + 14}" style="fill:var(--mut)">x_d</text>`;
    s.innerHTML = h;
  }

  /* ---------- testi ---------- */
  const REGC: Record<string, string> = { acc: '#b03a48', fb: 'var(--mut)', dep: 'var(--warn)', wi: '#5a6fd6', si: 'var(--acc)' };
  function texts() {
    const m = M;
    $('bigC').textContent = fmt(m.C * 1e7, 3) + ' fF/µm²';
    $('bigC2').innerHTML = S.bigSub(fmt((m.C / m.Cox) * 100, 0), fmt((m.C * 1e7 * P.a * P.a) / 1000, 2), fmt(P.a, 0));
    const bd = $('badge');
    bd.textContent = S.regions[m.reg]; bd.style.background = REGC[m.reg];
    const kvv = [fmt(m.vgb) + ' V', fmt(m.psi, 3) + ' V', fmt(P.VFB) + ' V', fmt(m.VT) + ' V', fmt(m.xd, 0) + ' nm', fmt(2 * m.phiF) + ' V'];
    $('kv').innerHTML = S.kv.map((a, i) => `<div><span>${a}</span><b>${kvv[i]}</b></div>`).join('');
    const t = S.explain(m.reg, { vgb: fmt(m.vgb), VFB: fmt(P.VFB), xd: fmt(m.xd, 0), psi: fmt(m.psi, 3), phiF: fmt(m.phiF, 3), VT: fmt(m.VT), xdmax: fmt(m.xdmax, 0), pctHF: fmt((m.C / m.Cox) * 100, 0), hf: !!P.hf });
    $('eh').textContent = t[0];
    $('et').innerHTML = t.slice(1).map((x) => `<p>${x}</p>`).join('');
    $('ef').innerHTML = `V<sub>GB</sub> = V<sub>FB</sub> + ψ<sub>s</sub> − Q<sub>s</sub>(ψ<sub>s</sub>)/C<sub>ox</sub><br>Q<sub>s</sub> = −sgn(ψ<sub>s</sub>)·√(2qε<sub>si</sub>N<sub>A</sub>kT/q)·F(ψ<sub>s</sub>)<br>V<sub>T</sub> = V<sub>FB</sub> + 2φ<sub>F</sub> + √(2qε<sub>si</sub>N<sub>A</sub>·2φ<sub>F</sub>)/C<sub>ox</sub> = ${fmt(m.VT)} V<br>C = C<sub>ox</sub>·C<sub>s</sub>/(C<sub>ox</sub> + C<sub>s</sub>), C<sub>s</sub> = −dQ<sub>s</sub>/dψ<sub>s</sub><br>= <b>${fmt(m.C * 1e7, 3)} fF/µm²</b>`;
    const ne = Math.floor(Math.log10(m.ni));
    const dv = [fmt(m.Cox * 1e7, 3) + ' fF/µm²', fmt(m.Cmin * 1e7, 3) + ' fF/µm²', fmt(m.phiF, 3) + ' V', fmt(m.VT) + ' V', fmt(m.xdmax, 0) + ' nm', fmt(m.ni / 10 ** ne, 1) + '·10' + sup(ne) + ' cm⁻³', fmt((m.Cox * 1e7 * P.a * P.a) / 1000, 2) + ' pF'];
    $('der').innerHTML = S.derived.map((a, i) => `<div>${a}<b>${dv[i]}</b></div>`).join('');
    const f = fieldInfo();
    const rows = S.fields({ Eox: f.Eox, Es: f.Es, Eoxs: fmtE(f.Eox), Ess: fmtE(f.Es), acc: m.reg === 'acc', LD: fmt(f.LD * 2, 0), hasXd: m.xd > 1, Ed0: fmtE(f.Ed0), xd: fmt(m.xd, 0) });
    $('ff').innerHTML = `<div class="sub">${S.fieldsTitle}</div>` + rows.map((a) => `<div class="frow"><span>${a[0]}<br><span class="sub">${a[2]}</span></span><b>${a[1]}</b></div>`).join('') + `<p class="sub" style="margin-top:10px">${S.fieldsNote}</p>`;
  }

  let tk = -1;
  function refresh() {
    syncSliders();
    M = model();
    if (P.tox !== tk) { tk = P.tox; geoUpd(); build3D(); size3D(); } else upd3D();
    texts(); drawSec(); drawCV(); drawQ(); drawEP();
    saveState(KEY, [P, V]);
  }

  /* ---------- avvio ---------- */
  init3D();
  tk = P.tox; geoUpd(); M = model();
  if (st) { build3D(); size3D(); st.orb.rad = st.orb.base; st.place(); }
  syncSliders(); texts(); setView(st ? '3d' : 'v'); drawCV(); drawQ(); drawEP();
  const ro = new ResizeObserver(() => { size3D(); drawSec(); drawCV(); drawEP(); });
  ro.observe(stage); ro.observe($('cvp')); ro.observe($('ep'));
  const vis = whenVisible(root);
  let last = performance.now(), t0 = 0;
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (vis.visible) {
      t0 += dt;
      if (sweep) { sweep.t += dt; const ph = (sweep.t % 10) / 10; V.G = -4 + 9 * (ph < 0.5 ? ph * 2 : 2 - ph * 2); refresh(); }
      stepCarriers(t0);
      if (view === '3d' && st) { upd3DPts(); st.renderer.render(st.scene, st.cam); } else updSec();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
