import * as THREE from 'three';
import type { Lang } from '../../i18n';
import { makeFormat } from '../core/format';
import { boxMesh, circleTex, clearGroup, makeLabel, makePoints, pointsMat, setLabel, stdMat } from '../core/three-kit';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { drawChart, si } from './chart';
import { makeFrame } from './frame';
import { resistanceStrings } from './resistance.strings';

const MAT = [
  { rho: 1.68e-8, a: 0.00393, col: 0xd08a55 }, { rho: 2.65e-8, a: 0.00429, col: 0xc0c4ca }, { rho: 9.71e-8, a: 0.00651, col: 0x8a8f96 },
  { rho: 1.1e-6, a: 0.0004, col: 0xa3a89a }, { rho: 3.5e-5, a: -0.0005, col: 0x50555c },
];
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
const BAND = ['#1b1b1b', '#7a4a21', '#d1312b', '#f07c1c', '#f3d02b', '#2f9e44', '#2b6fd6', '#8a4fd6', '#8c8c8c', '#f4f4f4', '#c9a43a', '#b8bcc2'];

/** Resistenza: urti degli elettroni con il reticolo, geometria, materiale e temperatura. */
export function initResistance(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = resistanceStrings(lang);
  const { fmt, fmtExp } = makeFormat(lang);
  const uid = root.id;
  const DEF = { mat: 3, V: 5, lL: 0, lA: Math.log10(0.2), T: 20 };
  const P: Record<string, number> = { ...DEF };
  const KEY = 'de-resistance';
  loadState(KEY, [P]);

  const rhoAt = (m: number, T: number) => MAT[m].rho * (1 + MAT[m].a * (T - 20));
  const model = () => {
    const L = 10 ** P.lL, A = 10 ** P.lA, rho = rhoAt(P.mat, P.T), R = (rho * L) / (A * 1e-6), I = P.V / R, Pw = P.V * I;
    return { L, A, rho, R, I, Pw, lvl: Pw < 0.25 ? 0 : Pw < 2 ? 1 : 2 };
  };
  let M = model();
  const fR = (v: number) => si(v, 'Ω', fmt);
  const fL = (v: number) => (v >= 1 ? fmt(v, 2) + ' m' : v >= 0.01 ? fmt(v * 100, 1) + ' cm' : fmt(v * 1000, 1) + ' mm');
  const fAr = (v: number) => (v >= 0.01 ? fmt(v, v < 1 ? 3 : 2) + ' mm²' : fmt(v * 1e6, 0) + ' µm²');

  const F = makeFrame(root, S.frame, ['3d', 'svg'], [15, 15], (i) => { if (i === 1) drawCircuit(); });
  const { $, st, sv } = F;

  /* ---------- 3D ---------- */
  const G = new THREE.Group(), dyn = new THREE.Group();
  const NE = 380;
  let ions: THREE.InstancedMesh | null = null, base: number[] = [], nIon = 0;
  let pts: THREE.Points | null = null, body: THREE.Mesh | null = null;
  const pos = new Float32Array(NE * 3), vel = new Float32Array(NE * 3);
  let Lv = 8, Sv = 2;
  const lp = makeLabel(), lm = makeLabel(), lr = makeLabel();
  const rnd = () => Math.random() * 2 - 1;
  const kick = (i: number, s: number) => { let x = 0, y = 0, z = 0, l = 0; do { x = rnd(); y = rnd(); z = rnd(); l = x * x + y * y + z * z; } while (l > 1 || l < 1e-3); l = Math.sqrt(l); vel[i * 3] = (x / l) * s; vel[i * 3 + 1] = (y / l) * s; vel[i * 3 + 2] = (z / l) * s; };
  if (st) {
    st.scene.add(G);
    G.add(dyn);
    pts = makePoints(NE, pointsMat(0.17, circleTex(), 0xffc928));
    G.add(pts);
    for (const l of [lp, lm, lr]) G.add(l);
  }
  function build3D() {
    if (!st) return;
    clearGroup(dyn);
    Lv = 4 + 2 * (P.lL + 3); Sv = 0.9 + 0.55 * (P.lA + 3);
    body = new THREE.Mesh(new THREE.BoxGeometry(Lv, Sv, Sv), stdMat(MAT[P.mat].col, { transparent: true, opacity: 0.2, depthWrite: false, emissive: 0xff3a10, emissiveIntensity: 0 }));
    dyn.add(body);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(Lv, Sv, Sv)), new THREE.LineBasicMaterial({ color: 0x777f8a }));
    dyn.add(edges);
    const metal = stdMat(0xc9ced5, { metalness: 0.6, roughness: 0.3 });
    dyn.add(boxMesh(-Lv / 2 - 0.35, -Lv / 2, -Sv / 2 - 0.15, Sv / 2 + 0.15, -Sv / 2 - 0.15, Sv / 2 + 0.15, metal), boxMesh(Lv / 2, Lv / 2 + 0.35, -Sv / 2 - 0.15, Sv / 2 + 0.15, -Sv / 2 - 0.15, Sv / 2 + 0.15, metal));
    const arr = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-Lv / 2 + 0.5, Sv / 2 + 0.7, 0), Lv - 1, 0x127a4a, 0.6, 0.4);
    dyn.add(arr);
    const sp = 0.8, nx = Math.max(3, Math.floor(Lv / sp)), ny = Math.max(2, Math.floor(Sv / sp));
    nIon = nx * ny * ny; base = [];
    ions = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 12, 8), stdMat(0x8f99a8, { roughness: 0.5 }), nIon);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < ny; k++) base.push(-Lv / 2 + (i + 0.5) * (Lv / nx), -Sv / 2 + (j + 0.5) * (Sv / ny), -Sv / 2 + (k + 0.5) * (Sv / ny));
    dyn.add(ions);
    for (let i = 0; i < NE; i++) { pos[i * 3] = (Math.random() - 0.5) * Lv; pos[i * 3 + 1] = (Math.random() - 0.5) * Sv * 0.9; pos[i * 3 + 2] = (Math.random() - 0.5) * Sv * 0.9; kick(i, 2); }
    lp.position.set(-Lv / 2 - 0.2, Sv / 2 + 1.0, 0); setLabel(lp, lang === 'it' ? 'polo +' : '+ terminal');
    lm.position.set(Lv / 2 + 0.2, Sv / 2 + 1.0, 0); setLabel(lm, lang === 'it' ? 'polo −' : '− terminal');
    lr.position.set(0, -Sv / 2 - 1.0, 0); setLabel(lr, 'R = ' + fR(M.R), 'I = ' + si(M.I, 'A', fmt));
    lr.scale.set(2.8, 0.93, 1);
    (body.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.min(0.9, Math.max(0, Math.log10(1 + M.Pw) / 2.2));
  }
  const tm = new THREE.Matrix4();
  function step(dt: number) {
    if (!pts || !ions) return;
    const amp = 0.06 * Math.sqrt((P.T + 273) / 293);
    for (let i = 0; i < nIon; i++) { tm.makeTranslation(base[i * 3] + rnd() * amp, base[i * 3 + 1] + rnd() * amp, base[i * 3 + 2] + rnd() * amp); ions.setMatrixAt(i, tm); }
    ions.instanceMatrix.needsUpdate = true;
    const rate = Math.max(3, 6 + 7 * Math.log10(M.rho / 1.5e-8) + 10 * ((P.T + 273) / 293 - 1));
    const acc = (32 * P.V) / 12 * (8 / Lv), pc = 1 - Math.exp(-dt * rate), hy = Sv / 2 * 0.92;
    for (let i = 0; i < NE; i++) {
      const j = i * 3;
      if (Math.random() < pc) kick(i, 2);
      vel[j] -= acc * dt;
      let x = pos[j] + vel[j] * dt, y = pos[j + 1] + vel[j + 1] * dt, z = pos[j + 2] + vel[j + 2] * dt;
      if (Math.abs(y) > hy) { vel[j + 1] = -vel[j + 1]; y = Math.sign(y) * hy; }
      if (Math.abs(z) > hy) { vel[j + 2] = -vel[j + 2]; z = Math.sign(z) * hy; }
      if (x < -Lv / 2) x += Lv; else if (x > Lv / 2) x -= Lv;
      pos[j] = x; pos[j + 1] = y; pos[j + 2] = z;
    }
    const a = pts.geometry.attributes.position as THREE.BufferAttribute;
    (a.array as Float32Array).set(pos);
    a.needsUpdate = true;
  }

  /* ---------- codice colori E12 ---------- */
  const code = (R: number) => {
    if (!(R >= 0.1 && R < 1e10)) return null;
    let best = { v: 0, e: 0, d: 1e9 };
    for (let e = -2; e <= 9; e++) for (const n of E12) { const v = n * 10 ** e, d = Math.abs(Math.log(v / R)); if (d < best.d) best = { v, e, d }; }
    if (best.d > 0.12) return null;
    const n = Math.round(best.v / 10 ** best.e);
    return { v: best.v, bands: [Math.floor(n / 10), n % 10, best.e >= 0 ? best.e : best.e === -1 ? 10 : 11, 10] };
  };

  /* ---------- circuito ---------- */
  function drawCircuit() {
    const c = code(M.R);
    let h = '';
    const w = (d: string) => `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linejoin="round"/>`;
    h += w('M150,262V120H310') + w('M390,120H420') + w('M720,120H850V440H150V298');
    h += `<path d="M110,262H190" stroke="var(--ink)" stroke-width="6"/><path d="M128,298H172" stroke="var(--ink)" stroke-width="10"/><text x="70" y="285" text-anchor="middle" style="font-weight:600">${fmt(P.V, 2)} V</text>`;
    h += `<circle cx="350" cy="120" r="40" fill="var(--pan)" stroke="var(--ink)" stroke-width="3"/><text x="350" y="130" text-anchor="middle" style="font:700 28px var(--font-display);fill:var(--ink)">A</text><text x="350" y="194" text-anchor="middle" style="font-weight:700;fill:var(--ok)">${si(M.I, 'A', fmt)}</text>`;
    h += `<rect x="420" y="92" width="300" height="56" rx="26" fill="#e9d7b4" stroke="var(--ink)" stroke-width="3"/>`;
    if (c) c.bands.forEach((b, i) => { h += `<rect x="${462 + i * 44 + (i === 3 ? 60 : 0)}" y="92" width="22" height="56" fill="${BAND[b]}" stroke="rgba(0,0,0,.25)"/>`; });
    if (M.lvl > 0) for (let k = 0; k < 3 * M.lvl; k++) h += `<path d="M${470 + k * 40},80 q10,-14 0,-28 q-10,-14 0,-28" fill="none" stroke="var(--acl)" stroke-width="3" opacity=".7"/>`;
    h += `<text x="570" y="196" text-anchor="middle" style="font-weight:700">R = ${fR(M.R)}</text>`;
    h += `<text x="570" y="226" text-anchor="middle" style="fill:var(--mut)">${c ? `${S.lbl.code}: ≈ ${fR(c.v)} · ${c.bands.map((b) => S.colors[b]).join(', ')}` : S.lbl.nocode}</text>`;
    h += `<path d="M420,120V330H500M640,330H720V120" fill="none" stroke="var(--acl)" stroke-width="3" stroke-dasharray="8 6"/>`;
    h += `<circle cx="570" cy="330" r="46" fill="var(--pan)" stroke="var(--ink)" stroke-width="3"/><text x="570" y="322" text-anchor="middle" style="font:700 28px var(--font-display);fill:var(--ink)">V</text><text x="570" y="352" text-anchor="middle" style="font-weight:700">${fmt(P.V, 2)} V</text>`;
    h += `<text x="570" y="420" text-anchor="middle" style="fill:var(--mut)">P = V·I = ${si(M.Pw, 'W', fmt)}</text>`;
    sv.setAttribute('viewBox', '20 40 960 440');
    sv.innerHTML = h;
  }

  /* ---------- grafici ---------- */
  function charts() {
    const Imax = (12 / M.R) * 1.1, line = (r: number): [number, number][] => [[0, 0], [12, 12 / r]];
    drawChart($<SVGSVGElement>('c1'), {
      x: [0, 12], y: [0, Imax], series: [{ pts: line(M.R / 2), color: 'var(--acc2)', width: 2, dash: '6 4' }, { pts: line(M.R * 2), color: 'var(--don)', width: 2, dash: '6 4' }, { pts: line(M.R), color: 'var(--acc)', width: 3 }],
      xLabel: S.axis[0], yLabel: S.axis[1], fx: (v) => fmt(v, 0), fy: (v) => si(v, 'A', fmt, 2),
      marks: [{ x: P.V, y: M.I, color: 'var(--acc)' }],
      texts: [{ x: 5.5, y: (5.5 / M.R) * 2 * 1.0, t: S.half[0], color: 'var(--acc2)' }, { x: 11, y: 11 / (2 * M.R) + Imax * 0.04, t: S.half[1], color: 'var(--don)', anchor: 'end' }, { x: 11, y: 11 / M.R + Imax * 0.04, t: 'R', color: 'var(--acc)', anchor: 'end' }],
    });
    const cols = ['var(--acc2)', 'var(--mut)', 'var(--acl)', 'var(--ok)', 'var(--ink)'];
    drawChart($<SVGSVGElement>('c2'), {
      x: [-50, 300], y: [0.7, 2.4],
      series: MAT.map((m, i) => ({ pts: [[-50, 1 + m.a * -70], [300, 1 + m.a * 280]] as [number, number][], color: cols[i], width: i === P.mat ? 3.5 : 1.6, dash: i === P.mat ? undefined : '5 4' })),
      xLabel: S.axis[2], yLabel: S.axis[3], fx: (v) => fmt(v, 0), fy: (v) => fmt(v, 1),
      vlines: [{ x: 20, color: 'var(--mut)', label: '20 °C' }],
      marks: [{ x: P.T, y: 1 + MAT[P.mat].a * (P.T - 20), color: cols[P.mat] }],
      texts: MAT.map((m, i) => ({ x: 296, y: Math.min(2.33, 1 + m.a * 280) + (i === 1 ? 0.06 : i === 4 ? -0.08 : 0.03), t: S.mats[i], color: cols[i], anchor: 'end' })),
    });
  }

  /* ---------- controlli ---------- */
  const SL = [
    { k: 'V', min: 0, max: 24, st: 0.05, f: (v: number) => fmt(v, 2) + ' V' },
    { k: 'lL', min: -3, max: 1, st: 0.01, f: (v: number) => fL(10 ** v) },
    { k: 'lA', min: -3, max: 1, st: 0.01, f: (v: number) => fAr(10 ** v) },
  ];
  $('msl').innerHTML = SL.map((s) => sliderHTML(`${uid}-${s.k}`, S.sl[s.k][0], S.sl[s.k][1])).join('');
  $('psl').innerHTML = sliderHTML(`${uid}-T`, S.sl.T[0], S.sl.T[1]);
  $('ex').innerHTML = `<div><div class="sub">${S.matTitle}</div><div class="seg">${S.mats.map((m, i) => `<button class="btn" data-mat="${i}">${m}</button>`).join('')}</div></div>`
    + `<div><div class="sub">${S.presetsTitle}</div><div class="row">${S.presets.map((p, i) => `<button class="btn" data-pre="${i}">${p}</button>`).join('')}</div></div>`;
  const sync = () => {
    for (const s of SL) syncSlider(root, `${uid}-${s.k}`, s.min, s.max, s.st, P[s.k], s.f(P[s.k]));
    syncSlider(root, `${uid}-T`, -50, 300, 1, P.T, fmt(P.T, 0) + ' °C');
    root.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach((b) => b.classList.toggle('pri', +b.dataset.mat! === P.mat));
  };
  for (const k of ['V', 'lL', 'lA', 'T']) root.querySelector(`#${uid}-${k}`)!.addEventListener('input', (e) => { P[k] = +(e.target as HTMLInputElement).value; refresh(k === 'lL' || k === 'lA'); });
  root.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach((b) => b.addEventListener('click', () => { P.mat = +b.dataset.mat!; refresh(true); }));
  root.querySelectorAll<HTMLButtonElement>('[data-pre]').forEach((b) => b.addEventListener('click', () => {
    Object.assign(P, [
      { mat: 0, lL: 0, lA: Math.log10(0.5), V: 0.1, T: 20 }, { mat: 3, lL: Math.log10(2), lA: Math.log10(0.2), V: 24, T: 200 },
      { mat: 4, lL: Math.log10(0.06), lA: Math.log10(3.1), V: 1.5, T: 20 }, { mat: 0, lL: -1, lA: Math.log10(0.00875), V: 0.1, T: 20 },
    ][+b.dataset.pre!]);
    refresh(true);
  }));
  $('rst').addEventListener('click', () => { Object.assign(P, DEF); refresh(true); });

  function texts() {
    $('big').textContent = fR(M.R);
    const bd = $('badge'); bd.textContent = S.badge[M.lvl]; bd.style.background = ['var(--ok)', 'var(--warn)', 'var(--acl)'][M.lvl];
    const kvv = [fmtExp(Math.log10(M.rho), 'Ω·m'), si(M.I, 'A', fmt), si(M.Pw, 'W', fmt), fmtExp(Math.log10(M.L / (M.A * 1e-6)), 'm⁻¹')];
    $('kv').innerHTML = S.kv.map((k, i) => `<div><span>${k}</span><b>${kvv[i]}</b></div>`).join('');
    const t = S.explain({ R: fR(M.R), mat: S.mats[P.mat], rho: fmtExp(Math.log10(M.rho), 'Ω·m'), L: fL(M.L), A: fAr(M.A), I: si(M.I, 'A', fmt), P: si(M.Pw, 'W', fmt), V: fmt(P.V, 2) + ' V', T: fmt(P.T, 0) + ' °C', lvl: M.lvl, metal: P.mat !== 4 });
    $('eh').textContent = t[0];
    $('et').innerHTML = t.slice(1).map((x) => `<p>${x}</p>`).join('');
    $('ef').innerHTML = `R = ρ·L / A = ${fR(M.R)}<br>ρ(T) = ρ<sub>20</sub>·(1 + α·(T − 20 °C))<br>I = V / R = ${si(M.I, 'A', fmt)}<br>P = V·I = R·I² = V²/R = ${si(M.Pw, 'W', fmt)}`;
  }
  function refresh(rebuild = false) {
    M = model();
    sync(); texts(); charts();
    if (rebuild || !body) build3D();
    else { setLabel(lr, 'R = ' + fR(M.R), 'I = ' + si(M.I, 'A', fmt)); if (body) (body.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.min(0.9, Math.max(0, Math.log10(1 + M.Pw) / 2.2)); }
    if (F.view === 1) drawCircuit();
    saveState(KEY, [P]);
  }
  refresh(true);
  F.setView(st ? 0 : 1);
  const ro = new ResizeObserver(() => charts());
  ro.observe($('c1')); ro.observe($('c2'));
  const vis = whenVisible(root);
  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (vis.visible && F.view === 0) { step(dt); F.render(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
