import * as THREE from 'three';
import type { Lang } from '../../i18n';
import { makeFormat } from '../core/format';
import { circleTex, makeLabel, makePoints, pointsMat, setLabel, stdMat } from '../core/three-kit';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { drawChart, si } from './chart';
import { currentStrings } from './current.strings';
import { makeFrame } from './frame';

const QE = 1.602e-19;
const MAT = [{ n: 8.49e28, vF: 1.57e6 }, { n: 18.1e28, vF: 2.03e6 }, { n: 5.86e28, vF: 1.39e6 }, { n: 5.9e28, vF: 1.4e6 }];

/** Corrente: elettroni che si agitano e scivolano in un filo; divisione della corrente tra rami. */
export function initCurrent(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = currentStrings(lang);
  const { fmt, fmtExp } = makeFormat(lang);
  const uid = root.id;
  const DEF = { lI: 0, ld: Math.log10(1.13), mat: 0, lk: 0.3 };
  const P: Record<string, number> = { ...DEF };
  const KEY = 'de-current';
  loadState(KEY, [P]);

  const model = () => {
    const I = 10 ** P.lI, d = 10 ** P.ld, Amm = Math.PI * (d / 2) ** 2, m = MAT[P.mat];
    const vd = I / (m.n * QE * Amm * 1e-6), J = I / Amm, k = 10 ** P.lk;
    return { I, d, Amm, vd, J, ne: I / QE, t1: 1 / vd, n: m.n, vF: m.vF, I1: I / (1 + k), I2: (I * k) / (1 + k), k, Jlvl: J < 1 ? 0 : J < 6 ? 1 : 2 };
  };
  let M = model();
  const fA = (v: number) => si(v, 'A', fmt);
  const fVd = (v: number) => (v >= 1e-3 ? fmt(v * 1e3, 2) + ' mm/s' : v >= 1e-6 ? fmt(v * 1e6, 2) + ' µm/s' : fmt(v * 1e9, 2) + ' nm/s');
  const fE = (v: number) => fmtExp(Math.log10(v), '').trim();

  const F = makeFrame(root, S.frame, ['3d', 'svg'], [15, 15], (i) => { if (i === 1) drawCircuit(); });
  const { $, st, sv } = F;

  /* ---------- 3D: il filo ---------- */
  const G = new THREE.Group();
  const NE = 650;
  let pts: THREE.Points | null = null, wire: THREE.Mesh | null = null, ring: THREE.Mesh | null = null;
  const pos = new Float32Array(NE * 3), dir = new Float32Array(NE * 3);
  let R = 1.2, count = 0, countT = 0;
  const cnt = makeLabel(), lI = makeLabel(), lE = makeLabel();
  const rnd = () => Math.random() * 2 - 1;
  const randDir = (i: number) => { let x = 0, y = 0, z = 0, l = 0; do { x = rnd(); y = rnd(); z = rnd(); l = x * x + y * y + z * z; } while (l > 1 || l < 1e-3); l = Math.sqrt(l); dir[i * 3] = x / l; dir[i * 3 + 1] = y / l; dir[i * 3 + 2] = z / l; };
  let arrI: THREE.ArrowHelper | null = null, arrE: THREE.ArrowHelper | null = null;
  if (st) {
    st.scene.add(G);
    wire = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 14, 48, 1, true), stdMat(0xd08a55, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, metalness: 0.3 }));
    wire.rotation.z = Math.PI / 2;
    G.add(wire);
    ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 12, 60), stdMat(0x13a06a, { emissive: 0x0a5a3a }));
    ring.rotation.y = Math.PI / 2;
    G.add(ring);
    pts = makePoints(NE, pointsMat(0.2, circleTex(), 0xffc928));
    (pts.geometry.attributes.position as THREE.BufferAttribute).array.set(pos);
    G.add(pts);
    arrI = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-3, 0, 0), 6, 0x127a4a, 0.7, 0.45);
    arrE = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(3, 0, 0), 6, 0xd9711c, 0.7, 0.45);
    G.add(arrI, arrE);
    for (const l of [cnt, lI, lE]) G.add(l);
    cnt.scale.multiplyScalar(1.5); lI.scale.multiplyScalar(1.4); lE.scale.multiplyScalar(1.4);
  }
  function placeWire() {
    R = 0.85 + 0.55 * (P.ld + 1);
    if (!wire || !ring || !arrI || !arrE) return;
    wire.scale.set(R, 1, R);
    ring.scale.set(R, R, R);
    arrI.position.set(-3, R + 0.9, 0); arrE.position.set(3, -R - 0.9, 0);
    lI.position.set(0, R + 1.9, 0); lE.position.set(0, -R - 1.9, 0); cnt.position.set(0, R + 3.1, -0.2);
    setLabel(lI, S.lbl.I + ' →', fA(M.I));
    setLabel(lE, '← ' + S.lbl.e, fVd(M.vd));
    for (let i = 0; i < NE; i++) {
      let y = 0, z = 0;
      do { y = rnd(); z = rnd(); } while (y * y + z * z > 1);
      pos[i * 3] = rnd() * 7; pos[i * 3 + 1] = y * R * 0.95; pos[i * 3 + 2] = z * R * 0.95;
      randDir(i);
    }
    count = 0; countT = 0;
  }
  function step(dt: number) {
    if (!pts) return;
    const vth = 2.6, vv = Math.max(0.02, Math.min(3, 0.55 * Math.sqrt(M.vd / 7.4e-5))), pc = 1 - Math.exp(-dt * 9);
    for (let i = 0; i < NE; i++) {
      const j = i * 3, x0 = pos[j];
      if (Math.random() < pc) randDir(i);
      let x = x0 + (dir[j] * vth - vv) * dt, y = pos[j + 1] + dir[j + 1] * vth * dt, z = pos[j + 2] + dir[j + 2] * vth * dt;
      if (y * y + z * z > R * R * 0.9) { dir[j + 1] = -dir[j + 1]; dir[j + 2] = -dir[j + 2]; y = pos[j + 1]; z = pos[j + 2]; }
      if (x0 > 0 && x <= 0) count++; else if (x0 < 0 && x >= 0) count--;
      if (x < -7) x += 14; else if (x > 7) x -= 14;
      pos[j] = x; pos[j + 1] = y; pos[j + 2] = z;
    }
    const a = pts.geometry.attributes.position as THREE.BufferAttribute;
    (a.array as Float32Array).set(pos);
    a.needsUpdate = true;
    countT += dt;
    if (countT > 0.25) { countT = 0; setLabel(cnt, S.lbl.cnt, String(count) + ' ←'); }
  }

  /* ---------- circuito con due rami ---------- */
  let flowT = 0;
  function drawCircuit() {
    const w = (i: number) => 4 + (10 * i) / M.I;
    const flow = (d: string, i: number, id: string) => `<path d="${d}" fill="none" stroke="var(--line)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path data-fl="${id}" d="${d}" fill="none" stroke="var(--ok)" stroke-width="${w(i)}" stroke-dasharray="2 26" stroke-linecap="round"/>`;
    const zig = (x0: number, x1: number, y: number) => { let d = `M${x0},${y}`; const n = 8, dx = (x1 - x0) / n; for (let k = 1; k < n; k++) d += `L${x0 + dx * k},${y + (k % 2 ? -16 : 16)}`; return d + `L${x1},${y}`; };
    const amm = (x: number, y: number, v: string, name: string) => `<circle cx="${x}" cy="${y}" r="34" fill="var(--pan)" stroke="var(--ink)" stroke-width="3"/><text x="${x}" y="${y + 9}" text-anchor="middle" style="font:700 26px var(--font-display);fill:var(--ink)">${name}</text><text x="${x}" y="${y + 66}" text-anchor="middle" style="font-weight:700;fill:var(--ok)">${v}</text>`;
    let h = '';
    h += flow('M120,230V100H226', M.I, 'a') + flow('M294,100H400', M.I, 'b');
    h += flow('M400,100H520', M.I1, 'c') + flow('M680,100H726', M.I1, 'd') + flow('M794,100H860', M.I1, 'e');
    h += flow('M400,100V280H520', M.I2, 'f') + flow('M680,280H726', M.I2, 'g') + flow('M794,280H860V100', M.I2, 'h');
    h += flow('M860,100H920V450H534', M.I, 'i') + flow('M466,450H120V330', M.I, 'j');
    h += `<path d="${zig(520, 680, 100)}" fill="none" stroke="var(--ink)" stroke-width="4"/><path d="${zig(520, 680, 280)}" fill="none" stroke="var(--ink)" stroke-width="4"/>`;
    h += `<text x="600" y="64" text-anchor="middle" style="font-weight:600">R1</text><text x="600" y="324" text-anchor="middle" style="font-weight:600">R2</text>`;
    h += `<path d="M80,230H160" stroke="var(--ink)" stroke-width="6"/><path d="M98,262H142" stroke="var(--ink)" stroke-width="10"/><path d="M80,298H160" stroke="var(--ink)" stroke-width="6"/><path d="M98,330H142" stroke="var(--ink)" stroke-width="10"/>`;
    h += `<circle cx="400" cy="100" r="8" fill="var(--ink)"/><circle cx="860" cy="100" r="8" fill="var(--ink)"/>`;
    h += amm(260, 100, fA(M.I), 'A') + amm(760, 100, fA(M.I1), 'A₁') + amm(760, 280, fA(M.I2), 'A₂') + amm(500, 450, fA(M.I), 'A');
    h += `<text x="430" y="200" style="fill:var(--mut)">I = I₁ + I₂</text>`;
    sv.setAttribute('viewBox', '40 40 920 480');
    sv.innerHTML = h;
  }
  function animFlow(dt: number) {
    flowT += dt;
    const sp = (i: number) => 40 * Math.max(0.15, Math.min(3, i / M.I));
    const map: Record<string, number> = { a: M.I, b: M.I, c: M.I1, d: M.I1, e: M.I1, f: M.I2, g: M.I2, h: M.I2, i: M.I, j: M.I };
    sv.querySelectorAll<SVGPathElement>('[data-fl]').forEach((p) => p.setAttribute('stroke-dashoffset', String(-(flowT * sp(map[p.dataset.fl!])) % 28)));
  }

  /* ---------- grafici ---------- */
  function charts() {
    const ser = [0.5, 1, 2].map((f, k) => {
      const A = Math.PI * ((M.d * f) / 2) ** 2;
      const pts: [number, number][] = [];
      for (let i = 0; i <= 80; i++) { const I = 10 ** (-3 + (4.5 * i) / 80); pts.push([I, (I / (M.n * QE * A * 1e-6)) * 1e3]); }
      return { pts, color: ['var(--acc2)', 'var(--acc)', 'var(--don)'][k], width: k === 1 ? 3 : 2, dash: k === 1 ? undefined : '6 4' };
    });
    drawChart($<SVGSVGElement>('c1'), {
      x: [1e-3, 10 ** 1.5], y: [1e-6, 10], xlog: true, ylog: true, series: ser,
      xLabel: S.axis[0], yLabel: S.axis[1], fx: (v) => si(v, 'A', fmt, 1).replace(/[,.]0+ /, ' '), fy: (v) => (v >= 1 ? fmt(v, 0) : '10' + `<tspan dy="-6" font-size="10">${Math.round(Math.log10(v))}</tspan>`),
      marks: [{ x: M.I, y: M.vd * 1e3, color: 'var(--acc)' }],
      texts: [0.5, 1, 2].map((f, k) => ({ x: 1.3e-3, y: (1.3e-3 / (M.n * QE * Math.PI * ((M.d * f) / 2) ** 2 * 1e-6)) * 1e3 * 1.8, t: S.dLbl(fmt(M.d * f, 2) + ' mm'), color: ['var(--acc2)', 'var(--acc)', 'var(--don)'][k] })),
    });
    // barre logaritmiche delle velocità
    const s = $<SVGSVGElement>('c2'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const vals = [M.vd, M.vF, 2e8, 3e8], lo = -9, hi = 9, m = { l: 16, r: 16, t: 16, b: 40 };
    const X = (v: number) => m.l + ((Math.log10(v) - lo) / (hi - lo)) * (W - m.l - m.r), bh = Math.min(34, (H - m.t - m.b) / 4 - 26);
    let h = '';
    for (let e = lo; e <= hi; e += 3) h += `<path d="M${X(10 ** e)},${m.t}V${H - m.b}" stroke="var(--line)"/><text x="${X(10 ** e)}" y="${H - m.b + 18}" text-anchor="middle">10<tspan dy="-6" font-size="10">${e}</tspan></text>`;
    const cols = ['var(--warn)', 'var(--e)', 'var(--fld)', 'var(--acc)'];
    vals.forEach((v, i) => {
      const y = m.t + i * ((H - m.t - m.b) / 4) + 20;
      h += `<text x="${m.l}" y="${y - 6}" style="font-weight:600">${S.speeds[i]}</text><rect x="${m.l}" y="${y}" width="${Math.max(2, X(v) - m.l)}" height="${bh}" rx="4" fill="${cols[i]}"/><text x="${X(v) > W - 120 ? X(v) - 8 : X(v) + 6}" y="${y + bh / 2 + 5}" text-anchor="${X(v) > W - 120 ? 'end' : 'start'}" style="font-weight:600;${X(v) > W - 120 ? 'fill:#fff' : ''}">${v < 1 ? fVd(v) : v < 1e7 ? fmt(v / 1000, 0) + ' km/s' : fmt(v / 1e3, 0) + ' km/s'}</text>`;
    });
    h += `<text x="${W - m.r}" y="${H - 4}" text-anchor="end" style="fill:var(--mut)">m/s</text>`;
    s.innerHTML = h;
  }

  /* ---------- controlli ---------- */
  const SL = [
    { k: 'lI', min: -3, max: 1.5, st: 0.01, f: (v: number) => fA(10 ** v) },
    { k: 'ld', min: -1, max: 0.7, st: 0.005, f: (v: number) => fmt(10 ** v, 2) + ' mm' },
  ];
  $('msl').innerHTML = SL.map((s) => sliderHTML(`${uid}-${s.k}`, S.sl[s.k][0], S.sl[s.k][1])).join('');
  $('psl').innerHTML = sliderHTML(`${uid}-lk`, S.sl.lk[0], S.sl.lk[1]);
  $('ex').innerHTML = `<div><div class="sub">${S.matTitle}</div><div class="seg">${S.mats.map((m, i) => `<button class="btn" data-mat="${i}">${m}</button>`).join('')}</div></div>`
    + `<div><div class="sub">${S.presetsTitle}</div><div class="row">${S.presets.map((p, i) => `<button class="btn" data-pre="${i}">${p}</button>`).join('')}</div></div>`;
  const sync = () => {
    for (const s of SL) syncSlider(root, `${uid}-${s.k}`, s.min, s.max, s.st, P[s.k], s.f(P[s.k]));
    syncSlider(root, `${uid}-lk`, -1, 1, 0.01, P.lk, fmt(10 ** P.lk, 2));
    root.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach((b) => b.classList.toggle('pri', +b.dataset.mat! === P.mat));
  };
  for (const k of ['lI', 'ld', 'lk']) root.querySelector(`#${uid}-${k}`)!.addEventListener('input', (e) => { P[k] = +(e.target as HTMLInputElement).value; refresh(k !== 'lk'); });
  root.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach((b) => b.addEventListener('click', () => { P.mat = +b.dataset.mat!; refresh(true); }));
  root.querySelectorAll<HTMLButtonElement>('[data-pre]').forEach((b) => b.addEventListener('click', () => {
    Object.assign(P, [{ lI: Math.log10(0.02), ld: Math.log10(0.4), mat: 0 }, { lI: Math.log10(2), ld: Math.log10(0.8), mat: 0 }, { lI: Math.log10(16), ld: Math.log10(1.6), mat: 0 }, { lI: Math.log10(0.5), ld: Math.log10(0.25), mat: 0 }][+b.dataset.pre!]);
    refresh(true);
  }));
  $('rst').addEventListener('click', () => { Object.assign(P, DEF); refresh(true); });

  function texts() {
    $('big').textContent = fVd(M.vd);
    const bd = $('badge'); bd.textContent = S.badge[M.Jlvl]; bd.style.background = ['var(--ok)', 'var(--acc)', 'var(--warn)'][M.Jlvl];
    const kvv = [fE(M.ne), fmt(M.J, M.J < 10 ? 2 : 1) + ' A/mm²', S.time(M.t1, fmt), fmt(M.Amm, M.Amm < 1 ? 3 : 2) + ' mm²', fE(M.n)];
    $('kv').innerHTML = S.kv.map((k, i) => `<div><span>${k}</span><b>${kvv[i]}</b></div>`).join('');
    const t = S.explain({ I: fA(M.I), ne: fE(M.ne), vd: fVd(M.vd), t1: S.time(M.t1, fmt), J: fmt(M.J, 2) + ' A/mm²', Jlvl: M.Jlvl, mat: S.mats[P.mat], k: fmt(M.k, 2), I1: fA(M.I1), I2: fA(M.I2) });
    $('eh').textContent = t[0];
    $('et').innerHTML = t.slice(1).map((x) => `<p>${x}</p>`).join('');
    $('ef').innerHTML = `I = Q / t &nbsp;·&nbsp; 1 A = 1 C/s<br>${lang === 'it' ? 'elettroni/s' : 'electrons/s'} = I / q = ${fE(M.ne)}<br>v<sub>d</sub> = I / (n·q·A) = ${fVd(M.vd)}<br>J = I / A = ${fmt(M.J, 2)} A/mm²<br>I = I<sub>1</sub> + I<sub>2</sub>, &nbsp; I<sub>1</sub>/I<sub>2</sub> = R<sub>2</sub>/R<sub>1</sub>`;
  }
  function refresh(rebuild = false) {
    M = model();
    sync(); texts(); charts();
    if (rebuild || !wire) placeWire(); else { setLabel(lI, S.lbl.I + ' →', fA(M.I)); }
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
    if (vis.visible) { if (F.view === 0) { step(dt); F.render(); } else animFlow(dt); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
