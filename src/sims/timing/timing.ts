import * as THREE from 'three';
import type { Lang } from '../../i18n';
import { makeFormat } from '../core/format';
import { boxMesh, makeLabel, makeStage, setLabel, stdMat, type Stage3D } from '../core/three-kit';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { capture, ffTimes, mtbf, nodes, T_MAX, type Capture, type FFParams } from './model';
import { timingStrings } from './strings';

/** Colore di un livello logico: blu = 0, grigio = metà, arancione = 1. */
const C0 = new THREE.Color(0x4a6fe3), CM = new THREE.Color(0x9aa0a8), C1 = new THREE.Color(0xf08a24);
const lvl = (c: THREE.Color, v: number) => {
  v = Math.max(0, Math.min(1, v));
  return v < 0.5 ? c.copy(C0).lerp(CM, 2 * v) : c.copy(CM).lerp(C1, 2 * v - 1);
};

/** Simulatore: dentro un flip-flop D, perché esistono setup e hold, metastabilità e sincronizzatori. */
export function initTiming(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = timingStrings(lang);
  const { fmt, fmtExp } = makeFormat(lang);
  const $ = <E extends Element = HTMLElement>(r: string) => root.querySelector(`[data-r="${r}"]`) as E;
  const uid = root.id;

  const DEF = { td: -220, dir: 0, tauIn: 60, tDin: 80, tCk: 110, tauR: 30, tSl: 150, jit: 0, fc: 8.3, fd: 6 };
  const P: Record<string, number> = { ...DEF };
  const KEY = 'de-timing';
  loadState(KEY, [P]);

  const ab = () => (P.dir ? [1, 0] : [0, 1]) as [number, number];
  const fp = () => P as unknown as FFParams;
  let TT = ffTimes(fp());
  let C: Capture = capture(fp(), P.td, 0, 1);
  const stateOf = () => {
    if (C.tres > 5 * P.tauR) return 'meta';
    if (P.td <= -TT.tsu) return 'early';
    if (P.td >= TT.th) return 'late';
    return P.td < 0 ? 'su' : 'ho';
  };

  /* ---------- tempo dell'animazione ---------- */
  let tNow = -300, playing = true;
  const range = () => {
    const lo = Math.min(P.td, -TT.tsu, TT.center) - 160;
    const hi = Math.max(P.tCk + Math.min(C.tres, 1500) + P.tSl + 220, TT.th + 150, 450);
    return [lo, hi] as [number, number];
  };

  /* ---------- rumore deterministico per i tentativi ---------- */
  const NG = 24;
  let sd = 7;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const gauss = Array.from({ length: NG }, () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd()));

  /* ---------- scena 3D ---------- */
  const stage = $('stage'), cv = $<HTMLCanvasElement>('cv'), sv = $<SVGSVGElement>('sv');
  let st: Stage3D | null = null;
  let view: 'ff' | 'well' | 'wave' = 'ff';
  const ffG = new THREE.Group(), wellG = new THREE.Group();
  type NodeKey = keyof ReturnType<typeof nodes>;
  const wires: { m: THREE.MeshStandardMaterial; k: NodeKey }[] = [];
  const bars: { o: THREE.Mesh; m: THREE.MeshStandardMaterial; onWhenLow: boolean }[] = [];
  const labels: Record<string, { s: THREE.Sprite; key: string }> = {};
  const tmpC = new THREE.Color();
  let surf: THREE.Mesh | null = null, ball: THREE.Mesh | null = null;
  const ghosts: THREE.Mesh[] = [];

  function lab(name: string, x: number, y: number, z: number, g: THREE.Group, sc = 1) {
    const s = makeLabel();
    s.position.set(x, y, z);
    s.scale.multiplyScalar(sc);
    g.add(s);
    labels[name] = { s, key: '' };
  }
  function setLab(name: string, a: string, b = '') {
    const l = labels[name];
    if (!l || l.key === a + '|' + b) return;
    l.key = a + '|' + b;
    setLabel(l.s, a, b);
  }

  function buildFF() {
    const board = stdMat(0x2a323c, { roughness: 0.9 }), metal = stdMat(0xc9ced5, { metalness: 0.6, roughness: 0.3 });
    const devM = stdMat(0x59616d, { roughness: 0.5 }), tgM = stdMat(0x3b4350, { roughness: 0.5 });
    ffG.add(boxMesh(-10.9, 8.3, -0.18, 0, -3.5, 4.6, board));
    // zone master e slave
    const zone = (x0: number, x1: number, c: number) => {
      const o = boxMesh(x0, x1, 0, 0.012, -0.9, 3.3, new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.35 }));
      ffG.add(o);
    };
    zone(-6.6, -1.2, 0x6f8fff); zone(-0.4, 4.9, 0xa07cff);
    const wire = (k: NodeKey, ...lines: [number, number][][]) => {
      const m = stdMat(0x999999, { roughness: 0.4 });
      for (const pts of lines) for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], w = 0.17;
        ffG.add(boxMesh(Math.min(x0, x1) - w / 2, Math.max(x0, x1) + w / 2, 0.02, 0.13, Math.min(z0, z1) - w / 2, Math.max(z0, z1) + w / 2, m));
      }
      wires.push({ m, k });
    };
    const tri = (x: number, z: number, dir: 1 | -1, bubble = true) => {
      const o = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 3), devM);
      o.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      o.position.set(x, 0.27, z);
      ffG.add(o);
      if (bubble) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10), devM); b.position.set(x + dir * 0.67, 0.27, z); ffG.add(b); }
    };
    const tg = (x: number, z: number, onWhenLow: boolean) => {
      ffG.add(boxMesh(x - 0.35, x + 0.35, 0, 0.36, z - 0.33, z + 0.33, tgM));
      const m = stdMat(0x2fa86a, { emissive: 0x000000 });
      const o = boxMesh(-0.48, 0.48, -0.05, 0.05, -0.1, 0.1, m);
      o.position.set(x, 0.5, z);
      ffG.add(o);
      bars.push({ o, m, onWhenLow });
    };
    // dato
    wire('d', [[-9.2, 0], [-8.58, 0]]);
    tri(-8.3, 0, 1, false);
    wire('di', [[-7.75, 0], [-6.35, 0]]);
    tg(-6, 0, true);
    wire('x', [[-5.65, 0], [-3.28, 0]], [[-5.1, 0], [-5.1, 2.6], [-4.75, 2.6]], [[-3.8, 2.6], [-4.05, 2.6]]);
    tri(-3, 0, 1);
    wire('xb', [[-2.2, 0], [-0.15, 0]], [[-1.6, 0], [-1.6, 2.6], [-2.72, 2.6]]);
    tri(-3, 2.6, -1);
    tg(-4.4, 2.6, false);
    tg(0.5, 0, false);
    wire('y', [[0.85, 0], [2.72, 0]], [[1.0, 0], [1.0, 2.6], [1.25, 2.6]], [[2.2, 2.6], [1.95, 2.6]]);
    tri(3, 0, 1);
    wire('q', [[3.8, 0], [7.5, 0]], [[4.4, 0], [4.4, 2.6], [3.28, 2.6]]);
    tri(3, 2.6, -1);
    tg(1.6, 2.6, true);
    // clock
    wire('clk', [[-10.4, -2.6], [-8.58, -2.6]], [[-9.7, -2.6], [-9.7, 3.9], [-8.58, 3.9]]);
    tri(-8.3, -2.6, 1, false);
    tri(-8.3, 3.9, 1);
    wire('clki', [[-7.75, -2.6], [0.5, -2.6]], [[-6, -2.6], [-6, -0.33]], [[0.5, -2.6], [0.5, -0.33]]);
    wire('clkb', [[-7.5, 3.9], [1.6, 3.9]], [[-4.4, 3.9], [-4.4, 2.93]], [[1.6, 3.9], [1.6, 2.93]]);
    // morsetti
    ffG.add(boxMesh(-9.6, -9.1, 0, 0.2, -0.3, 0.3, metal), boxMesh(-10.8, -10.3, 0, 0.2, -2.9, -2.3, metal), boxMesh(7.4, 7.9, 0, 0.2, -0.3, 0.3, metal));
    lab('d', -9.4, 1.2, 0.4, ffG, 1.2);
    lab('clk', -10.2, 1.2, -2.2, ffG, 1.2);
    lab('q', 7.4, 1.2, 0.4, ffG, 1.2);
    lab('x', -4.4, 1.6, 0.8, ffG, 1.2);
    lab('m', -3.9, 0.9, -1.4, ffG, 1.1);
    lab('s', 2.2, 0.9, -1.4, ffG, 1.1);
    lab('time', -1, 3, -3.3, ffG, 1.5);
    ffG.position.set(1.3, 0, -0.55);
  }

  /* paesaggio di energia del nodo X */
  const VX0 = -0.25, VX1 = 1.25, WX = 12;
  const xOf = (v: number) => -WX / 2 + ((v - VX0) / (VX1 - VX0)) * WX;
  const Uc = (v: number) => { const u = v - 0.5; return 16 * (2 * u ** 4 - u * u); };
  const Uo = (v: number, d: number) => 16 * (-0.125 + 0.25 * (v - d) ** 2);
  let blendNow = 0, dNow = 0;
  const U = (v: number) => Math.min(3.2, 0.8 * ((1 - blendNow) * Uo(v, dNow) + blendNow * Uc(v)));
  function buildWell() {
    const g = new THREE.PlaneGeometry(WX, 3.4, 180, 6);
    g.rotateX(-Math.PI / 2);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    surf = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
    wellG.add(surf);
    ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 18), stdMat(0xffffff, { roughness: 0.3, emissive: 0x333333 }));
    wellG.add(ball);
    for (let i = 0; i < NG; i++) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), stdMat(0xffffff, { roughness: 0.4 }));
      wellG.add(o); ghosts.push(o);
    }
    lab('w0', xOf(0), -2.4, 2.2, wellG, 0.85);
    lab('w1', xOf(1), -2.4, 2.2, wellG, 0.85);
    lab('wr', xOf(0.5), 1.0, 0, wellG, 0.9);
    lab('wt', 0, 3.3, -1.4, wellG, 1.1);
    wellG.position.y = 0.4;
  }
  function updWell(t: number) {
    if (!surf || !ball) return;
    const [a, b] = ab();
    blendNow = Math.max(0, Math.min(1, (t - P.tCk) / 20 + 0.5));
    dNow = t >= P.td + P.tDin ? b : a;
    const pos = surf.geometry.attributes.position as THREE.BufferAttribute, col = surf.geometry.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const v = VX0 + ((pos.getX(i) + WX / 2) / WX) * (VX1 - VX0);
      pos.setY(i, U(v));
      lvl(tmpC, v);
      col.setXYZ(i, tmpC.r * 0.85 + 0.1, tmpC.g * 0.85 + 0.1, tmpC.b * 0.85 + 0.1);
    }
    pos.needsUpdate = col.needsUpdate = true;
    surf.geometry.computeVertexNormals();
    const xv = nodes(fp(), P.td, a, b, C, t).x;
    ball.position.set(xOf(xv), U(xv) + 0.3, 0);
    const jit = P.jit;
    ghosts.forEach((o, i) => {
      o.visible = jit > 0;
      if (!jit) return;
      const td = P.td + jit * gauss[i], c = capture(fp(), td, a, b), v = nodes(fp(), td, a, b, c, t).x;
      o.position.set(xOf(v), U(v) + 0.14, -1.45 + (2.9 * i) / (NG - 1));
      (o.material as THREE.MeshStandardMaterial).color.copy(lvl(tmpC, c.cap ? 0.9 : 0.1));
    });
    setLab('w0', '0', S.lbl.zero === '0' ? '' : '');
    setLab('w1', '1', 'V_DD');
    labels.wr.s.visible = blendNow > 0.5;
    setLab('wr', S.lbl.ridge);
    setLab('wt', 't = ' + fmt(t, 0) + ' ps', blendNow > 0.5 ? (lang === 'it' ? 'porta staccata: retroazione' : 'gate cut off: feedback') : (lang === 'it' ? 'porta che conduce: segue il dato' : 'gate conducting: follows the data'));
  }
  function updFF(t: number) {
    const [a, b] = ab(), n = nodes(fp(), P.td, a, b, C, t);
    for (const w of wires) { lvl(w.m.color, n[w.k]); w.m.emissive.copy(w.m.color).multiplyScalar(0.35); }
    for (const br of bars) {
      const on = br.onWhenLow ? 1 - n.clki : n.clki;
      br.o.position.y = 0.42 + (1 - on) * 0.45;
      br.o.rotation.z = (1 - on) * 0.5;
      br.m.color.setHex(on > 0.5 ? 0x2fa86a : 0xc94a5c);
      br.m.emissive.copy(br.m.color).multiplyScalar(0.4);
    }
    const v = (x: number) => fmt(x, 2);
    setLab('d', 'D = ' + (n.d > 0.5 ? 1 : 0));
    setLab('clk', 'CLK = ' + (n.clk > 0.5 ? 1 : 0));
    setLab('q', 'Q', v(n.q) + ' V_DD');
    setLab('x', 'X', v(n.x) + ' V_DD');
    setLab('m', S.lbl.master);
    setLab('s', S.lbl.slave);
    setLab('time', 't = ' + fmt(t, 0) + ' ps', t < 0 ? (lang === 'it' ? 'prima del fronte' : 'before the edge') : (lang === 'it' ? 'dopo il fronte' : 'after the edge'));
  }
  function init3D() {
    st = makeStage(cv);
    if (!st) return;
    buildFF(); buildWell();
    st.scene.add(ffG, wellG);
  }

  /* ---------- forme d'onda (SVG) ---------- */
  let wv: { X: (t: number) => number; inv: (x: number) => number; top: number; bot: number } | null = null;
  function drawWave() {
    const W = sv.clientWidth, H = sv.clientHeight;
    if (!W) return;
    const [lo, hi] = range(), [a, b] = ab();
    const m = { l: W < 500 ? 78 : 104, r: 16, t: 34, b: 40 }, nr = 6, rh = (H - m.t - m.b) / nr;
    const X = (t: number) => m.l + ((t - lo) / (hi - lo)) * (W - m.l - m.r);
    wv = { X, inv: (x: number) => lo + ((x - m.l) / (W - m.l - m.r)) * (hi - lo), top: m.t, bot: H - m.b };
    let h = '';
    const x0 = X(Math.max(lo, -TT.tsu)), x1 = X(Math.min(hi, TT.th));
    if (TT.th > -TT.tsu) h += `<rect x="${Math.min(x0, x1)}" y="${m.t - 6}" width="${Math.abs(x1 - x0)}" height="${H - m.t - m.b + 6}" fill="var(--warn)" opacity=".16"/>`;
    const yOf = (r: number, v: number) => m.t + r * rh + rh * 0.82 - v * rh * 0.6;
    const N = 500, pts = (r: number, f: (t: number) => number) =>
      Array.from({ length: N + 1 }, (_, i) => { const t = lo + ((hi - lo) * i) / N; return (i ? 'L' : 'M') + X(t).toFixed(1) + ',' + yOf(r, f(t)).toFixed(1); }).join('');
    const nd = (t: number) => nodes(fp(), P.td, a, b, C, t);
    const keys: NodeKey[] = ['clk', 'clki', 'd', 'di', 'x', 'q'];
    keys.forEach((k, r) => {
      h += `<path d="M${m.l},${m.t + (r + 1) * rh}H${W - m.r}" stroke="var(--line)"/><text x="${m.l - 8}" y="${yOf(r, 0.5) + 4}" text-anchor="end" style="${r >= 4 ? 'font-weight:600' : ''}">${S.rows[r]}</text>`;
      if (k === 'x' || k === 'q') h += `<path d="M${m.l},${yOf(r, 0.5)}H${W - m.r}" stroke="var(--mut)" stroke-dasharray="2 4"/>`;
      h += `<path d="${pts(r, (t) => nd(t)[k])}" fill="none" stroke="${k === 'x' || k === 'q' ? 'var(--acc)' : 'var(--ink)'}" stroke-width="${k === 'x' || k === 'q' ? 2.6 : 2}"/>`;
    });
    // riferimenti verticali
    h += `<path d="M${X(0)},${m.t - 6}V${H - m.b}" stroke="var(--ink)" stroke-dasharray="4 4"/><path d="M${X(P.tCk)},${m.t + rh}V${H - m.b}" stroke="var(--mut)" stroke-dasharray="2 4"/>`;
    h += `<path d="M${X(P.td)},${m.t + 2 * rh}V${m.t + 3 * rh}" stroke="var(--acc2)" stroke-width="3"/><circle cx="${X(P.td)}" cy="${m.t + 2 * rh + 6}" r="6" fill="var(--acc2)" style="cursor:ew-resize"/>`;
    // frecce setup / hold
    const ya = m.t - 12, arr = (xa: number, xb: number, txt: string) => {
      if (Math.abs(xb - xa) < 2) return '';
      const d = xb > xa ? 1 : -1;
      return `<path d="M${xa},${ya}H${xb}M${xb - 6 * d},${ya - 4}L${xb},${ya}L${xb - 6 * d},${ya + 4}" stroke="var(--warn)" stroke-width="1.6" fill="none"/><text x="${xb + 4 * d}" y="${ya + 4}" text-anchor="${d > 0 ? 'start' : 'end'}" class="lbl" style="fill:var(--warn);font-weight:600">${txt}</text>`;
    };
    h += arr(X(0), X(-TT.tsu), 't<tspan dy="3" font-size="10">su</tspan>') + arr(X(0), X(TT.th), 't<tspan dy="3" font-size="10">h</tspan>');
    // t_CQ sulla riga di Q
    const tq = Math.min(C.tcq, hi), yq = m.t + 5 * rh + 10;
    if (C.cap !== a) h += `<path d="M${X(0)},${yq}H${X(tq)}" stroke="var(--fld)" stroke-width="1.6"/><text x="${(X(0) + X(tq)) / 2}" y="${yq + 14}" text-anchor="middle" class="lbl" style="fill:var(--fld);font-weight:600">t<tspan dy="3" font-size="10">CQ</tspan><tspan dy="-3"> = ${C.tres >= T_MAX ? '∞' : fmt(C.tcq, 0) + ' ps'}</tspan></text>`;
    const xs = niceT(hi - lo, W < 500 ? 4 : 8);
    for (let t = Math.ceil(lo / xs) * xs; t <= hi; t += xs) h += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${fmt(t, 0)}</text>`;
    h += `<text x="${W - m.r}" y="${H - 6}" text-anchor="end" style="fill:var(--mut)">${S.axT}</text>`;
    h += `<path data-cur d="M0,${m.t - 6}V${H - m.b}" stroke="var(--fld)" stroke-width="2" opacity=".8"/>`;
    sv.innerHTML = h;
  }
  const niceT = (span: number, n: number) => { const r = span / n, p = 10 ** Math.floor(Math.log10(r)), f = r / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; };
  function updWaveCursor(t: number) {
    if (!wv) return;
    const c = sv.querySelector('[data-cur]');
    if (c) c.setAttribute('transform', `translate(${wv.X(t).toFixed(1)},0)`);
  }
  let dragging = false;
  const setTdFromX = (e: PointerEvent) => {
    if (!wv) return;
    const r = sv.getBoundingClientRect();
    P.td = Math.round(Math.max(-600, Math.min(400, wv.inv(e.clientX - r.left))) * 2) / 2;
    refresh();
  };
  sv.addEventListener('pointerdown', (e) => { if (view !== 'wave') return; dragging = true; sv.setPointerCapture(e.pointerId); setTdFromX(e); });
  sv.addEventListener('pointermove', (e) => { if (dragging) setTdFromX(e); });
  sv.addEventListener('pointerup', () => { dragging = false; });

  /* ---------- grafico t_CQ(t_D) ---------- */
  function drawCQ() {
    const s = $<SVGSVGElement>('cq'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const [a, b] = ab();
    const lo = Math.min(-TT.tsu, TT.center) - 3 * P.tauIn - 40, hi = Math.max(TT.th, TT.center) + 2 * P.tauIn + 60;
    const ymax = TT.tcq0 + 9 * P.tauR, m = { l: 56, r: 14, t: 22, b: 36 };
    const X = (t: number) => m.l + ((t - lo) / (hi - lo)) * (W - m.l - m.r), Y = (v: number) => H - m.b - (Math.min(v, ymax * 1.05) / ymax) * (H - m.t - m.b);
    let h = '';
    const ys = niceT(ymax, 5);
    for (let v = 0; v <= ymax; v += ys) h += `<path d="M${m.l},${Y(v)}H${W - m.r}" stroke="var(--line)"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, 0)}</text>`;
    const xs = niceT(hi - lo, W < 420 ? 4 : 7);
    for (let t = Math.ceil(lo / xs) * xs; t <= hi; t += xs) h += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${fmt(t, 0)}</text>`;
    if (TT.th > -TT.tsu) h += `<rect x="${X(-TT.tsu)}" y="${m.t}" width="${X(TT.th) - X(-TT.tsu)}" height="${H - m.t - m.b}" fill="var(--warn)" opacity=".14"/>`;
    h += `<path d="M${X(0)},${m.t}V${H - m.b}" stroke="var(--ink)" stroke-dasharray="4 4"/>`;
    h += `<path d="M${m.l},${Y(TT.tcq0 * 1.1)}H${W - m.r}" stroke="var(--warn)" stroke-dasharray="5 4"/><text x="${W - m.r - 4}" y="${Y(TT.tcq0 * 1.1) - 6}" text-anchor="end" class="lbl" style="fill:var(--warn)">+10%</text>`;
    // campioni, più fitti vicino al punto peggiore
    const ts: number[] = [];
    for (let i = 0; i <= 700; i++) ts.push(lo + ((hi - lo) * i) / 700);
    for (let k = -9; k <= 0; k += 0.25) { ts.push(TT.center + P.tauIn * 10 ** k, TT.center - P.tauIn * 10 ** k); }
    ts.sort((p, q) => p - q);
    let seg = '', cur = -1;
    const flush = (col: string) => { if (seg) h += `<path d="${seg}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round"/>`; };
    let lastPt = '';
    for (const t of ts) {
      if (t < lo || t > hi) continue;
      const c = capture(fp(), t, a, b), isNew = c.cap === b ? 1 : 0, pt = X(t).toFixed(1) + ',' + Y(c.tcq).toFixed(1);
      if (isNew !== cur) { if (cur >= 0) flush(cur ? 'var(--acc2)' : 'var(--acc)'); seg = lastPt ? 'M' + lastPt + 'L' + pt : 'M' + pt; cur = isNew; }
      else seg += 'L' + pt;
      lastPt = pt;
    }
    flush(cur ? 'var(--acc2)' : 'var(--acc)');
    const tdc = Math.max(lo, Math.min(hi, P.td));
    h += `<circle cx="${X(tdc)}" cy="${Y(C.tcq)}" r="6" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/>`;
    h += `<path d="M${m.l},${m.t}V${H - m.b}H${W - m.r}" stroke="var(--ink)" fill="none"/><text x="${m.l}" y="${m.t - 8}" style="fill:var(--mut)">t<tspan dy="3" font-size="10">CQ</tspan><tspan dy="-3"> (ps)</tspan></text><text x="${W - m.r}" y="${H - 4}" text-anchor="end" style="fill:var(--mut)">t<tspan dy="3" font-size="10">D</tspan><tspan dy="-3"> (ps)</tspan></text>`;
    h += `<text x="${X(-TT.tsu) - 4}" y="${m.t + 14}" text-anchor="end" class="lbl" style="fill:var(--warn)">−t<tspan dy="3" font-size="10">su</tspan></text><text x="${X(TT.th) + 4}" y="${m.t + 14}" class="lbl" style="fill:var(--warn)">t<tspan dy="3" font-size="10">h</tspan></text>`;
    h += `<text x="${m.l + 8}" y="${H - m.b - 10}" class="lbl" style="fill:var(--acc2);font-weight:600">${S.newOld[0]}</text><text x="${W - m.r - 8}" y="${H - m.b - 10}" text-anchor="end" class="lbl" style="fill:var(--acc);font-weight:600">${S.newOld[1]}</text>`;
    s.innerHTML = h;
  }

  /* ---------- grafico MTBF ---------- */
  const fmtDur = (s: number) => {
    const it = lang === 'it';
    if (!isFinite(s) || s > 1e40) return '> 10⁴⁰ s';
    if (s < 1e-3) return fmt(s * 1e6, 1) + ' µs';
    if (s < 1) return fmt(s * 1e3, 1) + ' ms';
    if (s < 120) return fmt(s, 1) + ' s';
    if (s < 7200) return fmt(s / 60, 0) + ' min';
    if (s < 172800) return fmt(s / 3600, 1) + (it ? ' ore' : ' h');
    const y = s / 3.156e7;
    if (y < 1) return fmt(s / 86400, 0) + (it ? ' giorni' : ' days');
    if (y < 1e5) return fmt(y, y < 10 ? 1 : 0) + (it ? ' anni' : ' years');
    return fmtExp(Math.log10(y), it ? 'anni' : 'years');
  };
  const trOf = (n: number, f: number) => Math.max(0, (n - 1) * (1e12 / f - TT.tcq0 - TT.tsu));
  function drawMT() {
    const s = $<SVGSVGElement>('mt'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const fl = 6, fh = 9.6, yl = -6, yh = 30, m = { l: 56, r: 14, t: 18, b: 36 };
    const X = (lf: number) => m.l + ((lf - fl) / (fh - fl)) * (W - m.l - m.r), Y = (ly: number) => H - m.b - ((Math.max(yl - 1, Math.min(yh + 1, ly)) - yl) / (yh - yl)) * (H - m.t - m.b);
    let h = `<clipPath id="${uid}-mc"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath>`;
    for (let e = yl; e <= yh; e += 6) h += `<path d="M${m.l},${Y(e)}H${W - m.r}" stroke="var(--line)"/><text x="${m.l - 6}" y="${Y(e) + 4}" text-anchor="end">10<tspan dy="-6" font-size="10">${e}</tspan></text>`;
    const fx = [[6, '1 MHz'], [7, '10 MHz'], [8, '100 MHz'], [9, '1 GHz']] as [number, string][];
    for (const [e, t] of fx) h += `<path d="M${X(e)},${m.t}V${H - m.b}" stroke="var(--line)"/><text x="${X(e)}" y="${H - m.b + 18}" text-anchor="middle">${t}</text>`;
    const refs = [0, Math.log10(86400), Math.log10(3.156e7), Math.log10(3.156e10), Math.log10(4.35e17)];
    refs.forEach((r, i) => { h += `<path d="M${m.l},${Y(r)}H${W - m.r}" stroke="var(--mut)" stroke-dasharray="2 4"/><text x="${m.l + 6}" y="${Y(r) - 4}" class="lbl" style="fill:var(--mut);font-size:12px">${S.mtRef[i]}</text>`; });
    const fbad = Math.log10(1e12 / (TT.tcq0 + TT.tsu));
    if (fbad < fh) h += `<rect x="${X(fbad)}" y="${m.t}" width="${X(fh) - X(fbad)}" height="${H - m.t - m.b}" fill="var(--acl)" opacity=".13"/>`;
    const cols = ['var(--acl)', 'var(--acc)', 'var(--ok)'];
    for (let n = 1; n <= 3; n++) {
      const d = Array.from({ length: 241 }, (_, i) => { const lf = fl + ((fh - fl) * i) / 240, f = 10 ** lf; return (i ? 'L' : 'M') + X(lf).toFixed(1) + ',' + Y(Math.log10(mtbf(P.tauR, TT.T0, f, 10 ** P.fd, trOf(n, f)))).toFixed(1); }).join('');
      h += `<path d="${d}" fill="none" stroke="${cols[n - 1]}" stroke-width="2.6" clip-path="url(#${uid}-mc)"/>`;
    }
    const f = 10 ** P.fc, my = Math.log10(mtbf(P.tauR, TT.T0, f, 10 ** P.fd, trOf(2, f)));
    h += `<path d="M${X(P.fc)},${m.t}V${H - m.b}" stroke="var(--ink)" stroke-dasharray="4 4"/><circle cx="${X(P.fc)}" cy="${Y(my)}" r="6" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/>`;
    h += `<path d="M${m.l},${m.t}V${H - m.b}H${W - m.r}" stroke="var(--ink)" fill="none"/><text x="${m.l}" y="${m.t - 6}" style="fill:var(--mut)">${S.mtAx[1]} (s)</text><text x="${W - m.r}" y="${H - 4}" text-anchor="end" style="fill:var(--mut)">${S.mtAx[0]}</text>`;
    s.innerHTML = h;
    $('mtl').innerHTML = S.mtSeries.map((t, i) => `<span><i style="background:${cols[i]}"></i>${t}</span>`).join('');
    $('mtv').innerHTML = `<span>${S.mtNow}</span><b>${fmtDur(10 ** my)}</b>`;
  }

  /* ---------- controlli ---------- */
  const PSL = [
    { k: 'tauIn', min: 10, max: 150, st: 1, f: (v: number) => fmt(v, 0) + ' ps' },
    { k: 'tDin', min: 0, max: 250, st: 1, f: (v: number) => fmt(v, 0) + ' ps' },
    { k: 'tCk', min: 0, max: 250, st: 1, f: (v: number) => fmt(v, 0) + ' ps' },
    { k: 'tauR', min: 5, max: 100, st: 1, f: (v: number) => fmt(v, 0) + ' ps' },
    { k: 'tSl', min: 30, max: 300, st: 1, f: (v: number) => fmt(v, 0) + ' ps' },
    { k: 'jit', min: 0, max: 60, st: 1, f: (v: number) => fmt(v, 0) + ' ps' },
  ];
  const fHz = (lf: number) => { const f = 10 ** lf; return f >= 1e9 ? fmt(f / 1e9, 2) + ' GHz' : f >= 1e6 ? fmt(f / 1e6, f >= 1e8 ? 0 : 1) + ' MHz' : f >= 1e3 ? fmt(f / 1e3, f >= 1e5 ? 0 : 1) + ' kHz' : fmt(f, 0) + ' Hz'; };
  const MSL = [
    { k: 'fc', min: 6, max: 9.6, st: 0.01, f: fHz },
    { k: 'fd', min: 1, max: 8, st: 0.01, f: (v: number) => { const f = 10 ** v, u = lang === 'it' ? ' cambi/s' : ' changes/s'; return f >= 1e6 ? fmt(f / 1e6, f >= 1e7 ? 0 : 1) + ' M' + u.trim() : f >= 1e3 ? fmt(f / 1e3, f >= 1e4 ? 0 : 1) + ' k' + u.trim() : fmt(f, 0) + u; } },
  ];
  $('tsl').innerHTML = sliderHTML(`${uid}-td`, S.td[0], S.td[1]);
  $('nsl').innerHTML = sliderHTML(`${uid}-tn`, S.tnow[0], S.tnow[1]);
  $('psl').innerHTML = PSL.map((s) => sliderHTML(`${uid}-${s.k}`, S.params[s.k][0], S.params[s.k][1])).join('');
  $('msl').innerHTML = MSL.map((s) => sliderHTML(`${uid}-${s.k}`, (s.k === 'fc' ? S.fc : S.fd)[0], (s.k === 'fc' ? S.fc : S.fd)[1])).join('');
  function syncSliders() {
    syncSlider(root, `${uid}-td`, -600, 400, 0.5, P.td, (P.td > 0 ? '+' : '') + fmt(P.td, Math.abs(P.td - Math.round(P.td)) > 0.01 && Math.abs(P.td - Math.round(P.td * 2) / 2) > 0.001 ? 2 : 1) + ' ps');
    for (const s of [...PSL, ...MSL]) syncSlider(root, `${uid}-${s.k}`, s.min, s.max, s.st, P[s.k], s.f(P[s.k]));
    root.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((b) => b.classList.toggle('pri', +b.dataset.dir! === P.dir));
  }
  function syncTime() {
    const [lo, hi] = range();
    syncSlider(root, `${uid}-tn`, Math.floor(lo), Math.ceil(hi), 1, tNow, (tNow > 0 ? '+' : '') + fmt(tNow, 0) + ' ps');
  }
  root.querySelector(`#${uid}-td`)!.addEventListener('input', (e) => { P.td = +(e.target as HTMLInputElement).value; refresh(); });
  root.querySelector(`#${uid}-tn`)!.addEventListener('input', (e) => { tNow = +(e.target as HTMLInputElement).value; playing = false; $('pl').textContent = S.play(false); syncTime(); });
  [...PSL, ...MSL].forEach((s) => root.querySelector(`#${uid}-${s.k}`)!.addEventListener('input', (e) => { P[s.k] = +(e.target as HTMLInputElement).value; refresh(); }));
  root.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((b) => b.addEventListener('click', () => { P.dir = +b.dataset.dir!; refresh(); }));
  root.querySelectorAll<HTMLButtonElement>('[data-pre]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.pre;
    P.td = k === 'early' ? -TT.tsu - 2.5 * P.tauIn - 40 : k === 'su' ? -TT.tsu : k === 'in' ? (TT.center - TT.tsu) / 2 : k === 'mid' ? TT.center + 0.003 : TT.th + 2 * P.tauIn + 40;
    tNow = range()[0]; playing = true; $('pl').textContent = S.play(true);
    refresh();
  }));
  $('rst').addEventListener('click', () => { Object.assign(P, DEF); refresh(); });
  $('pl').addEventListener('click', () => { playing = !playing; $('pl').textContent = S.play(playing); });
  const tabs = { ff: $('t-ff'), well: $('t-well'), wave: $('t-wave') };
  function setView(v: typeof view) {
    if (!st && v !== 'wave') v = 'wave';
    view = v;
    for (const k in tabs) tabs[k as keyof typeof tabs].setAttribute('aria-selected', String(k === v));
    const show3 = v !== 'wave';
    cv.style.display = show3 ? 'block' : 'none';
    sv.style.display = show3 ? 'none' : 'block';
    $('rv').style.display = show3 ? '' : 'none';
    $('cap').textContent = st ? S.caps[v] : S.noGL + ' ' + S.caps.wave;
    $('leg').style.display = v === 'ff' ? '' : 'none';
    ffG.visible = v === 'ff'; wellG.visible = v === 'well';
    resetCam();
    drawWave();
  }
  function resetCam() {
    if (!st) return;
    st.resize(stage.clientWidth, stage.clientHeight, view === 'well' ? 12 : 25);
    st.reset();
    if (view === 'ff') { st.orb.th = -0.12; st.orb.ph = 0.9; st.orb.tx = 0; st.orb.ty = 0; }
    else { st.orb.th = 0; st.orb.ph = 0.32; st.orb.tx = 0; st.orb.ty = 0.3; }
    st.place();
  }
  for (const k in tabs) tabs[k as keyof typeof tabs].addEventListener('click', () => setView(k as typeof view));
  $('rv').addEventListener('click', resetCam);

  /* ---------- testi ---------- */
  const STC: Record<string, string> = { early: 'var(--ok)', late: 'var(--ok)', su: 'var(--warn)', ho: 'var(--warn)', meta: 'var(--don)' };
  function texts() {
    const [a, b] = ab(), stt = stateOf();
    $('big').textContent = C.tres >= T_MAX ? S.never : fmt(C.tcq, 0) + ' ps';
    const bd = $('badge');
    bd.textContent = S.states[stt]; bd.style.background = STC[stt];
    let trial = '';
    if (P.jit > 0) { let k = 0; for (let i = 0; i < NG; i++) k += capture(fp(), P.td + P.jit * gauss[i], a, b).cap; trial = `<div><span>${S.trials}</span><b>${k} / ${NG}</b></div>`; }
    const kvv = [fmt(TT.tsu, 1) + ' ps', fmt(TT.th, 1) + ' ps', fmt(TT.tsu + TT.th, 1) + ' ps', fmt(C.v0, 3) + ' V<sub>DD</sub>', C.tres >= T_MAX ? '∞' : fmt(C.tres, 0) + ' ps', String(C.cap) + (C.cap === b && a !== b ? ' (' + S.newOld[0] + ')' : ' (' + S.newOld[1] + ')')];
    $('kv').innerHTML = S.kv.map((k, i) => `<div><span>${k}</span><b>${kvv[i]}</b></div>`).join('') + trial;
    const t = S.explain(stt, { td: (P.td > 0 ? '+' : '') + fmt(P.td, 1), a: String(a), b: String(b), cap: String(C.cap), v0: fmt(C.v0, 3), tres: C.tres >= T_MAX ? '∞' : fmt(C.tres, 0), tcq: C.tres >= T_MAX ? '∞' : fmt(C.tcq, 0), tcq0: fmt(TT.tcq0, 0), tsu: fmt(TT.tsu, 1), th: fmt(TT.th, 1), late: P.td > 0 });
    $('eh').textContent = t[0];
    $('et').innerHTML = t.slice(1).map((x) => `<p>${x}</p>`).join('');
    const eps = fmt(TT.thr, 3);
    $('ef').innerHTML = `V<sub>X</sub> = b + (a − b)·e<sup>−(t<sub>CK,int</sub> − t<sub>D</sub> − t<sub>D,int</sub>)/τ<sub>in</sub></sup> = ${fmt(C.v0, 3)} V<sub>DD</sub><br>t<sub>res</sub> = τ·ln(½ V<sub>DD</sub> / |V<sub>X</sub> − ½ V<sub>DD</sub>|)<br>t<sub>su</sub> = t<sub>D,int</sub> − t<sub>CK,int</sub> + τ<sub>in</sub>·ln(1/(½ − ε)) = ${fmt(TT.tsu, 1)} ps<br>t<sub>h</sub> = t<sub>CK,int</sub> − t<sub>D,int</sub> − τ<sub>in</sub>·ln(1/(½ + ε)) = ${fmt(TT.th, 1)} ps<br>ε = ½·e<sup>−0,1·t<sub>CQ0</sub>/τ</sup> = ${eps} ${lang === 'it' ? '(ritardo +10%)' : '(+10% delay)'}<br>MTBF = e<sup>t<sub>r</sub>/τ</sup> / (T<sub>0</sub>·f<sub>clk</sub>·f<sub>dati</sub>), T<sub>0</sub> = 2τ<sub>in</sub>`.replace('0,1', lang === 'it' ? '0,1' : '0.1').replace('f<sub>dati</sub>', lang === 'it' ? 'f<sub>dati</sub>' : 'f<sub>data</sub>');
  }

  function refresh() {
    const [a, b] = ab();
    TT = ffTimes(fp());
    C = capture(fp(), P.td, a, b);
    syncSliders();
    const [lo, hi] = range();
    if (tNow < lo || tNow > hi) tNow = lo;
    syncTime();
    texts(); drawWave(); drawCQ(); drawMT();
    if (view === 'ff') updFF(tNow); else if (view === 'well') updWell(tNow);
    saveState(KEY, [P]);
  }

  /* ---------- avvio ---------- */
  init3D();
  refresh();
  setView(st ? 'ff' : 'wave');
  const ro = new ResizeObserver(() => { if (st) st.resize(stage.clientWidth, stage.clientHeight, view === 'well' ? 12 : 25); drawWave(); drawCQ(); drawMT(); });
  ro.observe(stage); ro.observe($('cq')); ro.observe($('mt'));
  const vis = whenVisible(root);
  let last = performance.now(), hold = 0;
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (vis.visible) {
      if (playing) {
        const [lo, hi] = range();
        if (hold > 0) { hold -= dt; if (hold <= 0) tNow = lo; }
        else { tNow += ((hi - lo) / 9) * dt; if (tNow >= hi) { tNow = hi; hold = 1.2; } }
        syncTime();
      }
      if (view === 'ff' && st) { updFF(tNow); st.renderer.render(st.scene, st.cam); }
      else if (view === 'well' && st) { updWell(tNow); st.renderer.render(st.scene, st.cam); }
      else updWaveCursor(tNow);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
