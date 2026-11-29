import * as THREE from 'three';
import type { Lang } from '../../i18n';
import { makeFormat } from '../core/format';
import { Q, EPS_SI, K_B, siEg, siNi, siMobility } from '../core/physics';
import { arrowSvg, fieldLen, niceStep } from '../core/svg';
import { boxMesh, circleTex, clearGroup, fieldArrow, holeTex, makeLabel, makePoints, makeStage, pointsMat, setLabel, stdMat, type Stage3D } from '../core/three-kit';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { diodeStrings } from './strings';

/** Simulatore del diodo a giunzione pn in silicio (giunzione brusca, modello di Shockley + generazione-ricombinazione + breakdown). */
export function initDiode(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = diodeStrings(lang);
  const { fmt, fmtI, fmtE, fmtExp } = makeFormat(lang);
  const $ = <E extends Element = HTMLElement>(r: string) => root.querySelector(`[data-r="${r}"]`) as E;
  const uid = root.id;

  const DEF = { V: 0, NA: 16, ND: 16, T: 300, VBR: 10, tau: -6, a: 100, Rs: 10, log: 0 };
  const P: Record<string, number> = { ...DEF };
  const KEY = 'de-diode';
  loadState(KEY, [P]);

  /* ---------- fisica ---------- */
  function base() {
    const T = P.T, kT = K_B * T, NA = 10 ** P.NA, ND = 10 ** P.ND, ni = siNi(T), tau = 10 ** P.tau, A = (P.a * 1e-4) ** 2;
    const Dn = siMobility('n', NA, T) * kT, Dp = siMobility('p', ND, T) * kT, Ln = Math.sqrt(Dn * tau), Lp = Math.sqrt(Dp * tau);
    const Is = Q * A * ni * ni * (Dn / (Ln * NA) + Dp / (Lp * ND));
    const Vbi = kT * Math.log((NA * ND) / (ni * ni));
    const Wof = (Vd: number) => Math.sqrt(((2 * EPS_SI * Math.max(0.02, Vbi - Vd)) / Q) * (1 / NA + 1 / ND));
    return { T, kT, NA, ND, ni, tau, A, Dn, Dp, Ln, Lp, Is, Vbi, Wof };
  }
  type Base = ReturnType<typeof base>;
  const ex = (x: number) => Math.exp(Math.min(80, x));
  /** Corrente in funzione della tensione sulla giunzione. */
  const Ij = (b: Base, Vd: number) => {
    const diff = b.Is * (ex(Vd / b.kT) - 1);
    const gr = ((Q * b.A * b.ni * b.Wof(Vd)) / (2 * b.tau)) * (ex(Vd / (2 * b.kT)) - 1);
    const bd = Vd < 0 ? -1e-3 * ex((-Vd - P.VBR) / 0.05) : 0;
    return diff + gr + bd;
  };
  /** Risolve V = V_D + I·R_s per bisezione. */
  const solve = (b: Base, V: number) => {
    let lo = Math.min(V, -P.VBR - 5), hi = Math.max(V, 1.3);
    for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (m + Ij(b, m) * P.Rs - V > 0) hi = m; else lo = m; }
    const Vd = (lo + hi) / 2;
    return { Vd, I: Ij(b, Vd) };
  };
  function model() {
    const b = base(), { Vd, I } = solve(b, P.V), W = b.Wof(Vd), xp = (W * b.ND) / (b.NA + b.ND), xn = (W * b.NA) / (b.NA + b.ND);
    const Emax = (Q * b.NA * xp) / EPS_SI, Cj = (EPS_SI * b.A) / W, Vt = Math.max(0.02, b.Vbi - Vd);
    const reg = Math.abs(P.V) < 0.005 ? 'eq' : Vd > 0 ? 'fwd' : Vd < -0.97 * P.VBR ? 'bd' : 'rev';
    return { ...b, Vd, I, W, xp, xn, Emax, Cj, Vt, reg, Eg: siEg(b.T) };
  }
  let M = model();

  /* ---------- geometria (1 unità di scena = 300 nm) ---------- */
  const L = 6, HY = 1.5, DZ = 1.5, NMU = 1 / 300;
  const xpV = () => Math.min(5.4, Math.max(0.04, M.xp * 1e7 * NMU));
  const xnV = () => Math.min(5.4, Math.max(0.04, M.xn * 1e7 * NMU));
  const Eat = (x: number) => {
    const a = xpV(), c = xnV();
    if (x < -a || x > c) return 0;
    return x < 0 ? (M.Emax * (x + a)) / a : (M.Emax * (c - x)) / c;
  };

  /* ---------- portatori (sul piano della sezione) ---------- */
  interface Pt { x: number; y: number; k: 'h' | 'e'; st: 0 | 1 | 2; life: number; vx: number }
  const pts: Pt[] = [];
  const NMAJ = 60;
  for (let i = 0; i < NMAJ; i++) {
    pts.push({ x: -L + Math.random() * (L - 0.5), y: (Math.random() - 0.5) * 2 * (HY - 0.12), k: 'h', st: 0, life: 0, vx: 0 });
    pts.push({ x: 0.5 + Math.random() * (L - 0.5), y: (Math.random() - 0.5) * 2 * (HY - 0.12), k: 'e', st: 0, life: 0, vx: 0 });
  }
  let accF = 0, accR = 0;
  function stepCarriers(dt: number) {
    const a = xpV(), c = xnV(), I = M.I;
    const fwdRate = M.reg === 'fwd' && I > 1e-10 ? Math.min(14, Math.max(0, (Math.log10(I) + 10) * 1.3)) : 0;
    const revRate = M.reg === 'bd' ? 16 : M.reg === 'rev' || M.reg === 'eq' ? (M.reg === 'eq' ? 0.25 : Math.min(2, 0.3 + Math.max(0, Math.log10(-I + 1e-30) + 13) * 0.25)) : 0;
    accF += fwdRate * dt; accR += revRate * dt;
    while (accF >= 1) {
      accF -= 1;
      // una lacuna e un elettrone superano il gradino e vengono iniettati dall'altra parte
      for (const k of ['h', 'e'] as const) {
        let best: Pt | null = null;
        for (const p of pts) if (p.k === k && p.st === 0 && (!best || (k === 'h' ? p.x > best.x : p.x < best.x))) best = p;
        if (best) { best.st = 1; best.life = 0.8 + Math.random() * 1.6; best.vx = k === 'h' ? 3.2 : -3.2; }
      }
    }
    while (accR >= 1) {
      accR -= 1;
      if (M.reg === 'bd') {
        const x = -a + Math.random() * (a + c), y = (Math.random() - 0.5) * 2 * (HY - 0.15);
        pts.push({ x, y, k: 'e', st: 2, life: 0, vx: 5 }, { x, y, k: 'h', st: 2, life: 0, vx: -5 });
      } else if (Math.random() < 0.5) pts.push({ x: -a - Math.random() * 0.8, y: (Math.random() - 0.5) * 2 * (HY - 0.15), k: 'e', st: 2, life: 0, vx: 4 });
      else pts.push({ x: c + Math.random() * 0.8, y: (Math.random() - 0.5) * 2 * (HY - 0.15), k: 'h', st: 2, life: 0, vx: -4 });
    }
    const jit = 1.2 * Math.sqrt(P.T / 300);
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      p.y += (Math.random() - 0.5) * jit * dt * 3;
      p.y = Math.max(-HY + 0.1, Math.min(HY - 0.1, p.y));
      if (p.st === 0) {
        p.x += (Math.random() - 0.5) * jit * dt * 3 + (M.reg === 'fwd' ? (p.k === 'h' ? 1 : -1) * Math.min(0.6, fwdRate * 0.04) * dt : 0);
        if (p.k === 'h') p.x = Math.max(-L + 0.1, Math.min(-a - 0.08, p.x));
        else p.x = Math.min(L - 0.1, Math.max(c + 0.08, p.x));
      } else if (p.st === 1) {
        const crossed = p.k === 'h' ? p.x > c : p.x < -a;
        if (!crossed) p.x += p.vx * dt;
        else {
          p.x += ((Math.random() - 0.5) * jit * 3 + (p.k === 'h' ? 0.5 : -0.5)) * dt;
          p.life -= dt;
          if (p.life <= 0 || Math.abs(p.x) > L - 0.1) {
            // ricombinazione: il portatore sparisce insieme a un maggioritario dell'altro tipo; i contatti ne forniscono di nuovi
            const other = pts.find((q) => q.k !== p.k && q.st === 0 && Math.abs(q.x - p.x) < 1.6) || pts.find((q) => q.k !== p.k && q.st === 0);
            p.st = 0; p.x = p.k === 'h' ? -L + 0.15 + Math.random() * 1.4 : L - 0.15 - Math.random() * 1.4; p.y = (Math.random() - 0.5) * 2 * (HY - 0.15);
            if (other) { other.x = other.k === 'h' ? -L + 0.15 + Math.random() * 1.4 : L - 0.15 - Math.random() * 1.4; other.y = (Math.random() - 0.5) * 2 * (HY - 0.15); }
          }
        }
      } else {
        p.x += p.vx * dt;
        if ((p.k === 'e' && p.x > c + 0.3) || (p.k === 'h' && p.x < -a - 0.3)) pts.splice(i, 1);
      }
    }
    if (pts.length > 260) pts.splice(2 * NMAJ, pts.length - 260);
  }

  /* ---------- 3D ---------- */
  const cv = $<HTMLCanvasElement>('cv'), sv = $<SVGSVGElement>('sv'), stage = $('stage');
  let st: Stage3D | null = null, dev: THREE.Group | null = null, dyn: THREE.Group | null = null, cut = true, showE = true;
  let view: '3d' | 'v' | 'b' = '3d';
  const mat: Record<string, THREE.Material> = {};
  let hPts: THREE.Points, ePts: THREE.Points, minusPts: THREE.Points, plusPts: THREE.Points;
  const lblA = () => makeLabel();
  let sprA: THREE.Sprite, sprK: THREE.Sprite;
  const signTex = (plus: boolean) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d')!;
    x.strokeStyle = plus ? '#1f3f9e' : '#9e2a3a'; x.lineWidth = 10; x.lineCap = 'round';
    x.beginPath(); x.moveTo(14, 32); x.lineTo(50, 32); if (plus) { x.moveTo(32, 14); x.lineTo(32, 50); } x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  function init3D() {
    st = makeStage(cv);
    if (!st) return;
    Object.assign(mat, {
      p: stdMat(0xeaa2ab), pd: stdMat(0xfbe0e4), nd: stdMat(0xdbe5fb), n: stdMat(0x6f93e8, { roughness: 0.6 }), met: stdMat(0xc9ced5, { metalness: 0.65, roughness: 0.3 }),
    });
    hPts = makePoints(300, pointsMat(0.75, holeTex()));
    ePts = makePoints(300, pointsMat(0.75, circleTex(), 0xffc928));
    minusPts = makePoints(400, pointsMat(0.3, signTex(false)));
    plusPts = makePoints(400, pointsMat(0.3, signTex(true)));
    sprA = lblA(); sprK = lblA();
    st.scene.add(sprA, sprK);
  }
  function build3D() {
    if (!st) return;
    if (dev) { st.scene.remove(dev); dev.traverse((o: any) => { if (o.geometry && !o.isPoints && !o.isArrowHelper) o.geometry.dispose(); }); }
    dev = new THREE.Group();
    const z0 = -DZ, z1 = cut ? 0 : DZ, a = xpV(), c = xnV();
    dev.add(boxMesh(-L, -a, -HY, HY, z0, z1, mat.p), boxMesh(-a, 0, -HY, HY, z0, z1, mat.pd), boxMesh(0, c, -HY, HY, z0, z1, mat.nd), boxMesh(c, L, -HY, HY, z0, z1, mat.n));
    dev.add(boxMesh(-L - 0.45, -L, -HY - 0.1, HY + 0.1, z0 - 0.1, cut ? 0.01 : DZ + 0.1, mat.met), boxMesh(L, L + 0.45, -HY - 0.1, HY + 0.1, z0 - 0.1, cut ? 0.01 : DZ + 0.1, mat.met));
    dyn = new THREE.Group();
    dev.add(dyn);
    for (const o of [hPts, ePts, minusPts, plusPts]) { o.visible = cut; dev.add(o); }
    sprA.position.set(-L - 0.2, HY + 0.9, cut ? -DZ / 2 : 0); sprK.position.set(L + 0.2, HY + 0.9, cut ? -DZ / 2 : 0);
    st.scene.add(dev);
    // ioni fissi sulla faccia del taglio
    const mp = minusPts.geometry.attributes.position as THREE.BufferAttribute, pp = plusPts.geometry.attributes.position as THREE.BufferAttribute;
    let i = 0, j = 0;
    for (let x = -a + 0.17; x < -0.05 && i < 400; x += 0.34) for (let y = -HY + 0.25; y < HY - 0.1 && i < 400; y += 0.5) mp.setXYZ(i++, x, y, 0.04);
    for (let x = 0.17; x < c - 0.05 && j < 400; x += 0.34) for (let y = -HY + 0.25; y < HY - 0.1 && j < 400; y += 0.5) pp.setXYZ(j++, x, y, 0.04);
    while (i < 400) mp.setXYZ(i++, 0, -99, 0);
    while (j < 400) pp.setXYZ(j++, 0, -99, 0);
    mp.needsUpdate = pp.needsUpdate = true;
    upd3D();
  }
  function upd3D() {
    if (!st || !dyn) return;
    clearGroup(dyn);
    if (cut && showE) {
      const a = xpV(), c = xnV(), n = Math.max(3, Math.round((a + c) / 0.6));
      for (let i = 0; i < n; i++) {
        const x = -a + ((a + c) * (i + 0.5)) / n, E = Eat(x);
        if (E < 1e3) continue;
        for (const y of [-0.85, 0, 0.85]) dyn.add(fieldArrow(x, y, -1, 0, (fieldLen(E) / 34) * 0.9, 0.1));
      }
    }
    setLabel(sprA, (lang === 'it' ? 'A  ' : 'A  ') + fmt(P.V) + ' V', S.sec.anode + ' (p)');
    setLabel(sprK, 'K  0 V', S.sec.cathode + ' (n)');
  }
  function upd3DPts() {
    if (!st || !cut) return;
    const h = hPts.geometry.attributes.position as THREE.BufferAttribute, e = ePts.geometry.attributes.position as THREE.BufferAttribute;
    let i = 0, j = 0;
    for (const p of pts) {
      if (p.k === 'h' && i < 300) h.setXYZ(i++, p.x, p.y, 0.07);
      else if (p.k === 'e' && j < 300) e.setXYZ(j++, p.x, p.y, 0.07);
    }
    while (i < 300) h.setXYZ(i++, 0, -99, 0);
    while (j < 300) e.setXYZ(j++, 0, -99, 0);
    h.needsUpdate = e.needsUpdate = true;
  }

  /* ---------- sezione (SVG) ---------- */
  let sm: { X: (v: number) => number; Y: (v: number) => number } | null = null;
  let dotsH: SVGElement[] = [], dotsE: SVGElement[] = [];
  function drawSection() {
    const W = sv.clientWidth, H = sv.clientHeight;
    if (!W) return;
    const top = 3.6, bot = -2.4, xl = -L - 1.2, xr = L + 1.2;
    const s = Math.min((W - 20) / (xr - xl), (H - 20) / (top - bot)), X = (x: number) => W / 2 + x * s, Y = (y: number) => H / 2 + ((top + bot) / 2) * s - y * s;
    sm = { X, Y };
    const a = xpV(), c = xnV(), rc = (x0: number, x1: number, f: string) => `<rect x="${X(x0)}" y="${Y(HY)}" width="${(x1 - x0) * s}" height="${2 * HY * s}" fill="${f}"/>`;
    let h = rc(-L, -a, 'var(--p)') + rc(-a, 0, 'var(--pdep)') + rc(0, c, 'var(--ndep)') + rc(c, L, 'var(--n)');
    h += `<rect x="${X(-L - 0.45)}" y="${Y(HY + 0.1)}" width="${0.45 * s}" height="${(2 * HY + 0.2) * s}" fill="var(--met)"/><rect x="${X(L)}" y="${Y(HY + 0.1)}" width="${0.45 * s}" height="${(2 * HY + 0.2) * s}" fill="var(--met)"/>`;
    let ions = '';
    for (let x = -a + 0.17; x < -0.05; x += 0.34) for (let y = -HY + 0.25; y < HY - 0.1; y += 0.5) ions += `M${X(x) - 4},${Y(y)}h8`;
    h += `<path d="${ions}" stroke="#9e2a3a" stroke-width="2"/>`;
    ions = '';
    for (let x = 0.17; x < c - 0.05; x += 0.34) for (let y = -HY + 0.25; y < HY - 0.1; y += 0.5) ions += `M${X(x) - 4},${Y(y)}h8M${X(x)},${Y(y) - 4}v8`;
    h += `<path d="${ions}" stroke="#1f3f9e" stroke-width="2"/>`;
    // circuito: fili e generatore
    const yw = 2.9, xa = -L - 0.22, xk = L + 0.22, gx = 0, gw = 0.9;
    h += `<path d="M${X(xa)},${Y(HY + 0.1)}V${Y(yw)}H${X(gx - gw)}M${X(gx + gw)},${Y(yw)}H${X(xk)}V${Y(HY + 0.1)}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
    const plusLeft = P.V >= 0;
    h += `<path d="M${X(gx - gw)},${Y(yw + 0.55)}V${Y(yw - 0.55)}" stroke="var(--ink)" stroke-width="${plusLeft ? 4 : 2}"/><path d="M${X(gx + gw)},${Y(yw + 0.3)}V${Y(yw - 0.3)}" stroke="var(--ink)" stroke-width="${plusLeft ? 2 : 4}"/>`;
    h += `<text x="${X(gx - gw)}" y="${Y(yw + 0.55) - 6}" text-anchor="middle" style="font-weight:700;font-size:16px">${plusLeft ? '+' : '−'}</text><text x="${X(gx + gw)}" y="${Y(yw + 0.55) - 6}" text-anchor="middle" style="font-weight:700;font-size:16px">${plusLeft ? '−' : '+'}</text>`;
    h += `<text x="${X(gx)}" y="${Y(yw + 0.55) - 22}" text-anchor="middle" class="lbl" style="font-weight:700">V = ${fmt(P.V)} V</text>`;
    if (Math.abs(M.I) > 1e-9) {
      // corrente convenzionale dentro il diodo: da sinistra a destra in diretta, al contrario in inversa
      const dir = M.I > 0 ? 1 : -1, xA = X(-1.6), xB = X(1.6), ya = Y(HY + 0.45);
      const tip = dir > 0 ? xB : xA, tail = dir > 0 ? xA : xB;
      h += `<path d="M${tail},${ya}L${tip},${ya}M${tip - 8 * dir},${ya - 6}L${tip},${ya}L${tip - 8 * dir},${ya + 6}" fill="none" stroke="var(--acc)" stroke-width="2.5"/><text x="${X(0)}" y="${ya - 8}" text-anchor="middle" class="lbl" style="fill:var(--acc);font-weight:600">I = ${fmtI(M.I)}</text>`;
    }
    h += `<text x="${X(-L / 2)}" y="${Y(-HY) + 22}" text-anchor="middle" class="lbl" style="font-weight:600">${S.sec.p}</text><text x="${X(L / 2)}" y="${Y(-HY) + 22}" text-anchor="middle" class="lbl" style="font-weight:600">${S.sec.n}</text>`;
    h += `<text x="${X(-L - 0.22)}" y="${Y(-HY) + 22}" text-anchor="middle" class="lbl" style="fill:var(--mut)">${S.sec.anode}</text><text x="${X(L + 0.22)}" y="${Y(-HY) + 22}" text-anchor="middle" class="lbl" style="fill:var(--mut)">${S.sec.cathode}</text>`;
    const yb = Y(-HY) + 40;
    h += `<path d="M${X(-a)},${yb - 6}v12M${X(c)},${yb - 6}v12M${X(-a)},${yb}H${X(c)}" stroke="var(--ink)" stroke-width="1.4"/><text x="${X((c - a) / 2)}" y="${yb + 18}" text-anchor="middle" class="lbl">W = ${fmtLen(M.W)}</text>`;
    if (showE) {
      const n = Math.max(3, Math.round((a + c) / 0.6));
      for (let i = 0; i < n; i++) { const x = -a + ((a + c) * (i + 0.5)) / n, E = Eat(x); if (E > 1e3) for (const y of [-0.85, 0, 0.85]) h += arrowSvg(X(x), Y(y), -1, 0, fieldLen(E) * 0.9, 2); }
    }
    h += `<g>${Array.from({ length: 260 }, () => '<circle r="4" fill="#fff" stroke="#b03a48" stroke-width="1.6" class="dh"/>').join('')}${Array.from({ length: 260 }, () => '<circle r="4" fill="var(--e)" stroke="#6a4b00" stroke-width=".8" class="de"/>').join('')}</g>`;
    sv.innerHTML = h;
    dotsH = [...sv.querySelectorAll<SVGElement>('.dh')]; dotsE = [...sv.querySelectorAll<SVGElement>('.de')];
  }
  function updSection() {
    if (!sm || !dotsH.length) return;
    let i = 0, j = 0;
    for (const p of pts) {
      const el = p.k === 'h' ? dotsH[i++] : dotsE[j++];
      if (!el) continue;
      el.setAttribute('visibility', 'visible'); el.setAttribute('cx', sm.X(p.x).toFixed(1)); el.setAttribute('cy', sm.Y(p.y).toFixed(1));
    }
    while (i < dotsH.length) dotsH[i++].setAttribute('visibility', 'hidden');
    while (j < dotsE.length) dotsE[j++].setAttribute('visibility', 'hidden');
  }
  const fmtLen = (cm: number) => (cm * 1e4 >= 1 ? fmt(cm * 1e4, 2) + ' µm' : fmt(cm * 1e7, 0) + ' nm');

  /* ---------- bande di energia (SVG) ---------- */
  function phi(x: number) {
    const a = xpV(), c = xnV(), Vt = M.Vt, Vp = (Vt * M.xp) / (M.xp + M.xn), Vn = Vt - Vp;
    if (x <= -a) return 0;
    if (x < 0) return Vp * ((x + a) / a) ** 2;
    if (x < c) return Vt - Vn * ((c - x) / c) ** 2;
    return Vt;
  }
  function drawBands() {
    const W = sv.clientWidth, H = sv.clientHeight;
    if (!W) return;
    const t = (M.T / 300) ** 1.5, Nc = 2.8e19 * t, Nv = 1.04e19 * t, kT = M.kT, Eg = M.Eg, Vt = M.Vt;
    const EFp = kT * Math.log(Nv / M.NA), EFn = EFp + M.Vd;
    const lo = -Vt - 0.35, hi = Eg + 0.35, m = { l: 54, r: 18, t: 52, b: 34 };
    const X = (x: number) => m.l + ((x + L) / (2 * L)) * (W - m.l - m.r), Y = (e: number) => m.t + ((hi - e) / (hi - lo)) * (H - m.t - m.b);
    const a = xpV(), c = xnV();
    let h = `<rect x="${X(-a)}" y="${m.t}" width="${X(c) - X(-a)}" height="${H - m.t - m.b}" fill="var(--pdep)" opacity=".5"/>`;
    const curve = (f: (x: number) => number) => Array.from({ length: 241 }, (_, i) => { const x = -L + (2 * L * i) / 240; return (i ? 'L' : 'M') + X(x).toFixed(1) + ',' + Y(f(x)).toFixed(1); }).join('');
    h += `<path d="${curve((x) => Eg - phi(x))}" fill="none" stroke="var(--ink)" stroke-width="2.5"/><path d="${curve((x) => -phi(x))}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>`;
    h += `<path d="M${X(-L)},${Y(EFp)}H${X(c)}" stroke="#c0394f" stroke-width="2" stroke-dasharray="7 5"/><path d="M${X(-a)},${Y(EFn)}H${X(L)}" stroke="var(--acc)" stroke-width="2" stroke-dasharray="7 5"/>`;
    let sd = 5;
    const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 16; i++) { const x = c + 0.2 + r() * (L - c - 0.4); h += `<circle cx="${X(x)}" cy="${Y(Eg - Vt) - 6 - r() * 10}" r="4" fill="var(--e)" stroke="#6a4b00" stroke-width=".8"/>`; }
    for (let i = 0; i < 16; i++) { const x = -L + 0.2 + r() * (L - a - 0.4); h += `<circle cx="${X(x)}" cy="${Y(0) + 6 + r() * 10}" r="4" fill="#fff" stroke="#b03a48" stroke-width="1.6"/>`; }
    if (M.reg === 'fwd') {
      const k = Math.min(8, Math.round((Math.log10(Math.max(M.I, 1e-12)) + 9) * 0.8));
      for (let i = 0; i < k; i++) { const x = -a - 0.2 - r() * 1.6; h += `<circle cx="${X(x)}" cy="${Y(Eg) - 6 - r() * 6}" r="4" fill="var(--e)" stroke="#6a4b00" stroke-width=".8"/>`; const x2 = c + 0.2 + r() * 1.6; h += `<circle cx="${X(x2)}" cy="${Y(-Vt) + 6 + r() * 6}" r="4" fill="#fff" stroke="#b03a48" stroke-width="1.6"/>`; }
    }
    // gradino
    const xs = X(L) - 70;
    h += `<path d="M${X(-L) + 8},${Y(Eg)}H${xs + 24}" stroke="var(--mut)" stroke-dasharray="2 4"/><path d="M${xs},${Y(Eg) + 3}V${Y(Eg - Vt) - 3}M${xs - 5},${Y(Eg) + 9}L${xs},${Y(Eg) + 2}L${xs + 5},${Y(Eg) + 9}M${xs - 5},${Y(Eg - Vt) - 9}L${xs},${Y(Eg - Vt) - 2}L${xs + 5},${Y(Eg - Vt) - 9}" fill="none" stroke="var(--fld)" stroke-width="2"/>`;
    h += `<text x="${xs - 8}" y="${(Y(Eg) + Y(Eg - Vt)) / 2 + 4}" text-anchor="end" class="lbl" style="fill:var(--fld);font-weight:600">${S.bands.step} q(V<tspan dy="3" font-size="10">bi</tspan><tspan dy="-3"> − V</tspan><tspan dy="3" font-size="10">D</tspan><tspan dy="-3">) = ${fmt(Vt, 2)} eV</tspan></text>`;
    const lab = (x: number, y: number, t: string, st = '', anc = 'start') => `<text x="${x}" y="${y}" text-anchor="${anc}" class="lbl" style="${st}">${t}</text>`;
    h += lab(m.l - 6, Y(Eg) + 4, S.bands.ec, '', 'end') + lab(m.l - 6, Y(0) + 4, S.bands.ev, '', 'end') + lab(X(c) + 6, Y(EFp) + 4, S.bands.efp, 'fill:#c0394f;font-weight:700');
    h += lab(X(L) - 4, Y(EFn) - 7, S.bands.efn, 'fill:var(--acc);font-weight:700', 'end');
    h += lab(X(-L / 2), H - 10, S.sec.p, 'font-weight:600', 'middle') + lab(X(L / 2), H - 10, S.sec.n, 'font-weight:600', 'middle') + lab(X((c - a) / 2), H - 10, S.sec.dep, 'fill:var(--mut)', 'middle');
    if (Math.abs(M.Vd) > 0.05) h += lab(X(-L / 2), Y(EFp) + (M.Vd > 0 ? 22 : -22), `E<tspan dy="3" font-size="10">Fn</tspan><tspan dy="-3"> − E</tspan><tspan dy="3" font-size="10">Fp</tspan><tspan dy="-3"> = qV</tspan><tspan dy="3" font-size="10">D</tspan><tspan dy="-3"> = ${fmt(M.Vd, 2)} eV</tspan>`, 'fill:var(--mut)', 'middle');
    sv.innerHTML = h;
    sm = null;
  }
  const drawView = () => { if (view === 'v') drawSection(); else if (view === 'b') drawBands(); };

  /* ---------- controlli ---------- */
  const PSL = [
    { k: 'NA', min: 14, max: 19, st: 0.05, f: (v: number) => fmtExp(v, 'cm⁻³') },
    { k: 'ND', min: 14, max: 19, st: 0.05, f: (v: number) => fmtExp(v, 'cm⁻³') },
    { k: 'T', min: 200, max: 450, st: 5, f: (v: number) => `${fmt(v, 0)} K (${fmt(v - 273.15, 0)} °C)` },
    { k: 'VBR', min: 2, max: 50, st: 0.5, f: (v: number) => fmt(v, 1) + ' V' },
    { k: 'tau', min: -9, max: -4, st: 0.1, f: (v: number) => { const t = 10 ** v; return t >= 1e-6 ? fmt(t * 1e6, t >= 1e-5 ? 0 : 1) + ' µs' : fmt(t * 1e9, 0) + ' ns'; } },
    { k: 'a', min: 10, max: 1000, st: 10, f: (v: number) => fmt(v, 0) + ' µm' },
    { k: 'Rs', min: 0, max: 100, st: 0.5, f: (v: number) => fmt(v, 1) + ' Ω' },
  ];
  $('vsl').innerHTML = sliderHTML(`${uid}-V`, S.volt[0], S.volt[1]);
  $('psl').innerHTML = PSL.map((s) => sliderHTML(`${uid}-${s.k}`, S.params[s.k][0], S.params[s.k][1])).join('');
  const vmin = () => -(P.VBR + 2);
  function syncSliders() {
    P.V = Math.max(vmin(), Math.min(1, P.V));
    syncSlider(root, `${uid}-V`, vmin(), 1, 0.005, P.V, fmt(P.V) + ' V');
    for (const s of PSL) syncSlider(root, `${uid}-${s.k}`, s.min, s.max, s.st, P[s.k], s.f(P[s.k]));
    $('lin').classList.toggle('pri', !P.log); $('lg').classList.toggle('pri', !!P.log);
  }
  root.querySelector(`#${uid}-V`)!.addEventListener('input', (e) => { sweep = null; P.V = +(e.target as HTMLInputElement).value; refresh(); });
  PSL.forEach((s) => root.querySelector(`#${uid}-${s.k}`)!.addEventListener('input', (e) => { P[s.k] = +(e.target as HTMLInputElement).value; refresh(); }));
  root.querySelectorAll<HTMLButtonElement>('[data-pre]').forEach((b) => b.addEventListener('click', () => {
    sweep = null;
    const t = b.dataset.pre;
    P.V = t === 'eq' ? 0 : t === 'f6' ? 0.6 : t === 'f75' ? 0.75 : t === 'r5' ? -5 : -(P.VBR + 1);
    refresh();
  }));
  $('rst').addEventListener('click', () => { sweep = null; Object.assign(P, DEF); refresh(); });
  $('lin').addEventListener('click', () => { P.log = 0; refresh(); });
  $('lg').addEventListener('click', () => { P.log = 1; refresh(); });
  let sweep: { t: number } | null = null;
  $('sw').addEventListener('click', () => { sweep = { t: 0 }; });
  $('sx').addEventListener('click', () => { sweep = null; });
  const tabs = { '3d': $('t-3d'), v: $('t-v'), b: $('t-b') };
  function setView(v: '3d' | 'v' | 'b') {
    view = v;
    for (const k in tabs) tabs[k as keyof typeof tabs].setAttribute('aria-selected', String(k === v));
    const show3 = v === '3d' && !!st;
    cv.style.display = show3 ? 'block' : 'none';
    sv.style.display = show3 ? 'none' : 'block';
    $('cut').style.display = $('rv').style.display = v === '3d' ? '' : 'none';
    $('fe').style.display = v === 'b' ? 'none' : '';
    $('cap').textContent = st || v !== '3d' ? S.caps[v] : S.noGL;
    if (!show3 && v === '3d') view = 'v';
    drawView();
  }
  for (const k in tabs) tabs[k as keyof typeof tabs].addEventListener('click', () => setView(k as '3d' | 'v' | 'b'));
  $('cut').addEventListener('click', () => { cut = !cut; $('cut').textContent = S.cutBtn(cut); build3D(); });
  $('fe').addEventListener('click', () => { showE = !showE; $('fe').textContent = S.fieldBtn(showE); upd3D(); drawView(); });
  $('rv').addEventListener('click', () => st?.reset());

  /* ---------- grafici ---------- */
  let ivKey = '', ivCache: { V: number; I: number }[] = [];
  function drawIV() {
    const s = $<SVGSVGElement>('iv'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const key = [P.NA, P.ND, P.T, P.VBR, P.tau, P.a, P.Rs].join();
    if (key !== ivKey) {
      ivKey = key; ivCache = [];
      const b = base(), v0 = vmin();
      for (let i = 0; i <= 500; i++) { const V = v0 + ((1 - v0) * i) / 500; ivCache.push({ V, I: solve(b, V).I }); }
    }
    const m = { l: 62, r: 14, t: 22, b: 34 }, v0 = vmin(), X = (v: number) => m.l + ((v - v0) / (1 - v0)) * (W - m.l - m.r);
    let h = '', Y: (i: number) => number;
    if (P.log) {
      const lo = -15, hi = 0;
      Y = (i: number) => H - m.b - ((Math.log10(Math.max(Math.abs(i), 1e-15)) - lo) / (hi - lo)) * (H - m.t - m.b);
      for (let e = lo; e <= hi; e += 3) h += `<path d="M${m.l},${Y(10 ** e)}H${W - m.r}" stroke="var(--line)"/><text x="${m.l - 6}" y="${Y(10 ** e) + 4}" text-anchor="end">10<tspan dy="-6" font-size="10">${e}</tspan></text>`;
      h += `<text x="${m.l}" y="${m.t - 8}" style="fill:var(--mut)">|I| (A)</text>`;
    } else {
      const top = Math.max(...ivCache.map((d) => d.I)), bot = Math.min(...ivCache.map((d) => d.I));
      const sc = Math.max(top, -bot) < 1 ? 1e3 : 1, un = sc === 1e3 ? 'mA' : 'A', hiV = top * sc, loV = Math.min(0, bot * sc), ys = niceStep(hiV - loV, 5);
      const yhi = Math.ceil(hiV / ys) * ys, ylo = Math.floor(loV / ys) * ys;
      Y = (i: number) => H - m.b - ((i * sc - ylo) / (yhi - ylo)) * (H - m.t - m.b);
      for (let v = ylo; v <= yhi + 1e-9; v += ys) h += `<path d="M${m.l},${Y(v / sc)}H${W - m.r}" stroke="${Math.abs(v) < 1e-9 ? 'var(--ink)' : 'var(--line)'}"/><text x="${m.l - 6}" y="${Y(v / sc) + 4}" text-anchor="end">${fmt(v, ys < 1 ? 1 : 0)}</text>`;
      h += `<text x="${m.l}" y="${m.t - 8}" style="fill:var(--mut)">I (${un})</text>`;
    }
    const xs = niceStep(1 - v0, W < 420 ? 4 : 8);
    for (let v = Math.ceil(v0 / xs) * xs; v <= 1 + 1e-9; v += xs) h += `<text x="${X(v)}" y="${H - m.b + 18}" text-anchor="middle">${fmt(v, xs < 1 ? 1 : 0)}</text>`;
    h += `<path d="M${X(0)},${m.t}V${H - m.b}" stroke="var(--mut)" stroke-dasharray="3 4"/><path d="M${m.l},${m.t}V${H - m.b}H${W - m.r}" stroke="var(--ink)" fill="none"/><text x="${W - m.r}" y="${H - 4}" text-anchor="end" style="fill:var(--mut)">V (V)</text>`;
    if (-P.VBR > v0) h += `<path d="M${X(-P.VBR)},${m.t}V${H - m.b}" stroke="var(--warn)" stroke-dasharray="3 4"/><text x="${X(-P.VBR) + 4}" y="${m.t + 12}" style="fill:var(--warn)">−V_BR</text>`;
    h += `<path d="${ivCache.map((d, i) => (i ? 'L' : 'M') + X(d.V).toFixed(1) + ',' + Math.max(m.t - 4, Math.min(H - m.b + 4, Y(d.I))).toFixed(1)).join('')}" fill="none" stroke="var(--acc)" stroke-width="3"/>`;
    h += `<circle cx="${X(P.V)}" cy="${Y(M.I)}" r="6" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/>`;
    s.innerHTML = h;
  }
  function drawProfiles() {
    const s = $<SVGSVGElement>('pr'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const xp = M.xp * 1e7, xn = M.xn * 1e7, span = xp + xn, x0 = -xp - span * 0.35, x1 = xn + span * 0.35;
    const m = { l: 76, r: 14, t: 10, b: 34 }, gap = 14, ph = (H - m.t - m.b - 2 * gap) / 3;
    const X = (x: number) => m.l + ((x - x0) / (x1 - x0)) * (W - m.l - m.r);
    let h = '';
    const panel = (k: number, title: string, path: string, zeroAt: number) => {
      const top = m.t + k * (ph + gap);
      h += `<rect x="${m.l}" y="${top}" width="${W - m.l - m.r}" height="${ph}" fill="none" stroke="var(--line)"/><path d="M${m.l},${top + zeroAt * ph}H${W - m.r}" stroke="var(--mut)" stroke-width="1"/><text x="${m.l - 8}" y="${top + ph / 2 + 4}" text-anchor="end" style="fill:var(--mut)">${title}</text>` + path;
    };
    // carica
    const rmax = Math.max(M.NA, M.ND), top0 = m.t, mid0 = top0 + ph / 2, rs = (ph / 2 - 4) / rmax;
    panel(0, S.prRows[0], `<rect x="${X(-xp)}" y="${mid0}" width="${X(0) - X(-xp)}" height="${M.NA * rs}" fill="var(--p)" stroke="#9e2a3a"/><rect x="${X(0)}" y="${mid0 - M.ND * rs}" width="${X(xn) - X(0)}" height="${M.ND * rs}" fill="var(--n)" stroke="#1f3f9e"/><text x="${X(-xp / 2)}" y="${mid0 + 14}" text-anchor="middle" class="lbl" style="font-size:12px">−qN<tspan dy="3" font-size="9">A</tspan></text><text x="${X(xn / 2)}" y="${mid0 - 5}" text-anchor="middle" class="lbl" style="font-size:12px">+qN<tspan dy="3" font-size="9">D</tspan></text>`, 0.5);
    // campo
    const t1 = m.t + ph + gap, eY = (e: number) => t1 + ph - (e / M.Emax) * (ph - 8);
    panel(1, S.prRows[1], `<path d="M${X(x0)},${eY(0)}L${X(-xp)},${eY(0)}L${X(0)},${eY(M.Emax)}L${X(xn)},${eY(0)}L${X(x1)},${eY(0)}" fill="color-mix(in srgb,var(--fld) 18%,transparent)" stroke="var(--fld)" stroke-width="2.5"/><text x="${X(0) + 6}" y="${eY(M.Emax) + 12}" class="lbl" style="font-size:12px;fill:var(--fld)">${fmtE(M.Emax)}</text>`, 1);
    // potenziale
    const t2 = m.t + 2 * (ph + gap), vY = (v: number) => t2 + ph - 4 - (v / M.Vt) * (ph - 10);
    const vp = (M.Vt * xp) / span;
    const pot = Array.from({ length: 121 }, (_, i) => {
      const x = x0 + ((x1 - x0) * i) / 120;
      const v = x <= -xp ? 0 : x < 0 ? vp * ((x + xp) / xp) ** 2 : x < xn ? M.Vt - (M.Vt - vp) * ((xn - x) / xn) ** 2 : M.Vt;
      return (i ? 'L' : 'M') + X(x).toFixed(1) + ',' + vY(v).toFixed(1);
    }).join('');
    panel(2, S.prRows[2], `<path d="${pot}" fill="none" stroke="var(--acc)" stroke-width="2.5"/><text x="${X(x1) - 4}" y="${vY(M.Vt) + 14}" text-anchor="end" class="lbl" style="font-size:12px;fill:var(--acc)">V<tspan dy="3" font-size="9">bi</tspan><tspan dy="-3"> − V</tspan><tspan dy="3" font-size="9">D</tspan><tspan dy="-3"> = ${fmt(M.Vt, 2)} V</tspan></text>`, 1);
    const xs = niceStep(x1 - x0, W < 420 ? 3 : 6);
    for (let v = Math.ceil(x0 / xs) * xs; v <= x1; v += xs) h += `<text x="${X(v)}" y="${H - m.b + 16}" text-anchor="middle">${fmt(v, 0)}</text>`;
    h += `<path d="M${X(0)},${m.t}V${H - m.b}" stroke="var(--ink)" stroke-dasharray="2 3"/><text x="${W - m.r}" y="${H - 4}" text-anchor="end" style="fill:var(--mut)">${S.prX}</text>`;
    s.innerHTML = h;
  }

  /* ---------- testi ---------- */
  const REGC: Record<string, string> = { eq: 'var(--mut)', fwd: 'var(--ok)', rev: '#5a6fd6', bd: 'var(--warn)' };
  function texts() {
    const m = M;
    $('bigI').textContent = fmtI(m.I);
    const bd = $('badge');
    bd.textContent = S.regions[m.reg]; bd.style.background = REGC[m.reg];
    const Cpf = m.Cj * 1e12, kvv = [fmt(m.Vd, 3) + ' V', fmt(m.Vbi, 3) + ' V', fmtLen(m.W), fmtLen(m.xp) + ' | ' + fmtLen(m.xn), fmtE(m.Emax), Cpf >= 1 ? fmt(Cpf, 2) + ' pF' : fmt(Cpf * 1e3, 1) + ' fF'];
    $('kv').innerHTML = S.kv.map((a, i) => `<div><span>${a}</span><b>${kvv[i]}</b></div>`).join('');
    const drop = P.V - m.Vd;
    const t = S.explain(m.reg, { V: fmt(P.V, 2), Vd: fmt(m.Vd, 3), Vbi: fmt(m.Vbi, 2), W: fmtLen(m.W), Wtxt: '', I: fmtI(m.I), Is: fmtI(m.Is), step: fmt(m.Vt, 2), VBR: fmt(P.VBR, 1), Emax: fmtE(m.Emax), Rs: fmt(P.Rs, 1) + ' Ω', drop: m.reg === 'fwd' && drop > 0.01 ? fmt(drop, 2) : '', fwdOn: m.I > 1e-6 });
    $('eh').textContent = t[0];
    $('et').innerHTML = t.slice(1).map((x) => `<p>${x}</p>`).join('');
    $('ef').innerHTML = `V<sub>bi</sub> = (kT/q)·ln(N<sub>A</sub>N<sub>D</sub>/n<sub>i</sub>²) = ${fmt(m.Vbi, 3)} V<br>W = √(2ε<sub>si</sub>(V<sub>bi</sub> − V<sub>D</sub>)/q · (1/N<sub>A</sub> + 1/N<sub>D</sub>)) = ${fmtLen(m.W)}<br>I = I<sub>S</sub>(e<sup>qV<sub>D</sub>/kT</sup> − 1) + I<sub>gen-ric</sub>, I<sub>S</sub> = ${fmtI(m.Is)}<br>V = V<sub>D</sub> + I·R<sub>s</sub>`;
  }

  let gk = '';
  function refresh() {
    syncSliders();
    M = model();
    const k = [xpV().toFixed(3), xnV().toFixed(3), cut].join();
    if (k !== gk) { gk = k; build3D(); } else upd3D();
    texts(); drawView(); drawIV(); drawProfiles();
    saveState(KEY, [P]);
  }

  /* ---------- avvio ---------- */
  init3D();
  refresh();
  if (st) { st.resize(stage.clientWidth, stage.clientHeight, 16); st.orb.th = -0.28; st.orb.ph = 0.4; st.orb.rad = st.orb.base; st.place(); }
  setView(st ? '3d' : 'v');
  const ro = new ResizeObserver(() => { if (st) st.resize(stage.clientWidth, stage.clientHeight, 16); drawView(); drawIV(); drawProfiles(); });
  ro.observe(stage); ro.observe($('iv')); ro.observe($('pr'));
  const vis = whenVisible(root);
  let last = performance.now();
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (vis.visible) {
      if (sweep) {
        sweep.t += dt;
        const ph = (sweep.t % 12) / 12, v0 = vmin(), u = ph < 0.5 ? ph * 2 : 2 - ph * 2;
        P.V = v0 + (1 - v0) * u;
        refresh();
      }
      stepCarriers(dt);
      if (view === '3d' && st) { upd3DPts(); st.renderer.render(st.scene, st.cam); }
      else if (view === 'v') updSection();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
