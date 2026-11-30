import * as THREE from 'three';
import type { Lang } from '../../i18n';
import { makeFormat } from '../core/format';
import { boxMesh, circleTex, clearGroup, makeLabel, makePoints, pointsMat, setLabel, stdMat } from '../core/three-kit';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { capacitorStrings } from './capacitor.strings';
import { drawChart, si } from './chart';
import { makeFrame } from './frame';

const EPS0 = 8.854e-12;
const MAT = [{ er: 1, col: 0 }, { er: 3.7, col: 0xf0e0b8 }, { er: 6, col: 0xc8b48a }, { er: 26, col: 0x9c7a46 }, { er: 2000, col: 0xe9e2d0 }];

/** Condensatore: armature, dielettrico, campo e carica/scarica RC. */
export function initCapacitor(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = capacitorStrings(lang);
  const { fmt } = makeFormat(lang);
  const uid = root.id;
  const DEF = { lAc: 1, ld: -1, mat: 1, V: 5, lR: 3, sp: 1 };
  const P: Record<string, number> = { ...DEF };
  const KEY = 'de-capacitor';
  loadState(KEY, [P]);

  const capOf = (m: number) => (EPS0 * MAT[m].er * 10 ** P.lAc * 1e-4) / (10 ** P.ld * 1e-3);
  let mode: 'ch' | 'dis' = 'ch', v0 = 0, tN = 0;
  const vcAt = (t: number) => (mode === 'ch' ? P.V + (v0 - P.V) * Math.exp(-t) : v0 * Math.exp(-t));
  const model = () => {
    const C = capOf(P.mat), R = 10 ** P.lR, tau = R * C, vc = vcAt(tN), I = mode === 'ch' ? (P.V - vc) / R : -vc / R, d = 10 ** P.ld * 1e-3;
    const st = mode === 'ch' ? (P.V - vc < Math.max(0.005, P.V * 0.005) ? 'full' : 'ch') : vc < Math.max(0.005, P.V * 0.005) ? 'empty' : 'dis';
    return { C, R, tau, vc, I, Q: C * vc, E: vc / d, U: 0.5 * C * vc * vc, st };
  };
  let M = model();
  const fV = (v: number) => fmt(v, 2) + ' V';
  const restart = () => { v0 = vcAt(tN); tN = 0; };

  const F = makeFrame(root, S.frame, ['3d', 'svg'], [14, 14], (i) => { if (i === 1) drawCircuit(); });
  const { $, st, sv } = F;

  /* ---------- 3D ---------- */
  const G = new THREE.Group(), dyn = new THREE.Group();
  const NGRID = 7, NDIP = 5;
  let plusM: THREE.InstancedMesh | null = null, minusM: THREE.InstancedMesh | null = null;
  const arrows: THREE.ArrowHelper[] = [];
  const dips: { o: THREE.Group; q: THREE.Quaternion }[] = [];
  let wirePts: THREE.Points | null = null, wirePath: THREE.Vector3[] = [], wireCum: number[] = [], wireL = 1, wOff = 0;
  let s = 4, g = 1.5;
  const NW = 60;
  const lC = makeLabel(), lV = makeLabel();
  if (st) { st.scene.add(G); G.add(dyn); for (const l of [lC, lV]) G.add(l); lC.scale.multiplyScalar(1.5); lV.scale.multiplyScalar(1.3); }
  function build3D() {
    if (!st) return;
    clearGroup(dyn); arrows.length = 0; dips.length = 0;
    s = 2.5 + 1.1 * (P.lAc + 1); g = 0.5 + 0.7 * (P.ld + 3);
    const metal = stdMat(0xc9ced5, { metalness: 0.6, roughness: 0.3 });
    dyn.add(boxMesh(-s / 2, s / 2, g / 2, g / 2 + 0.14, -s / 2, s / 2, metal), boxMesh(-s / 2, s / 2, -g / 2 - 0.14, -g / 2, -s / 2, s / 2, metal));
    if (MAT[P.mat].col) {
      dyn.add(new THREE.Mesh(new THREE.BoxGeometry(s * 0.98, g * 0.96, s * 0.98), stdMat(MAT[P.mat].col, { transparent: true, opacity: 0.28, depthWrite: false })));
      for (let i = 0; i < NDIP; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < NDIP; k++) {
        const o = new THREE.Group();
        const a = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), stdMat(0xc94a5c)), b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), stdMat(0x3f6fe0));
        a.position.y = 0.13; b.position.y = -0.13;
        o.add(a, b, new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 6), stdMat(0x999999)));
        o.position.set(-s / 2 + (i + 0.5) * (s / NDIP), -g / 4 + j * (g / 2), -s / 2 + (k + 0.5) * (s / NDIP));
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3));
        o.quaternion.copy(q);
        dyn.add(o); dips.push({ o, q });
      }
    }
    plusM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 12, 8), stdMat(0xc94a5c, { emissive: 0x4a0a14 }), NGRID * NGRID);
    minusM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 12, 8), stdMat(0x3f6fe0, { emissive: 0x0a1a4a }), NGRID * NGRID);
    dyn.add(plusM, minusM);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
      const ar = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(-s / 2 + (i + 0.5) * (s / 4), g / 2 - 0.05, -s / 2 + (k + 0.5) * (s / 4)), Math.max(0.3, g - 0.15), 0x0a8a5c, 0.22, 0.16);
      (ar.line.material as THREE.Material).transparent = true; (ar.cone.material as THREE.Material).transparent = true;
      dyn.add(ar); arrows.push(ar);
    }
    // fili, resistenza e batteria
    const xb = -s / 2 - 3.2, yt = g / 2 + 1.8, yb = -g / 2 - 1.8;
    const cu = stdMat(0xb87333, { metalness: 0.4, roughness: 0.4 });
    const seg = (a: number[], b: number[]) => dyn.add(boxMesh(Math.min(a[0], b[0]) - 0.06, Math.max(a[0], b[0]) + 0.06, Math.min(a[1], b[1]) - 0.06, Math.max(a[1], b[1]) + 0.06, -0.06, 0.06, cu));
    wirePath = [new THREE.Vector3(0, g / 2 + 0.15, 0), new THREE.Vector3(0, yt, 0), new THREE.Vector3(xb, yt, 0), new THREE.Vector3(xb, 0.7, 0), new THREE.Vector3(xb, -0.7, 0), new THREE.Vector3(xb, yb, 0), new THREE.Vector3(0, yb, 0), new THREE.Vector3(0, -g / 2 - 0.15, 0)];
    for (let i = 0; i < wirePath.length - 1; i++) if (i !== 3) seg(wirePath[i].toArray(), wirePath[i + 1].toArray());
    dyn.add(boxMesh(xb / 2 - 0.8, xb / 2 + 0.8, yt - 0.28, yt + 0.28, -0.28, 0.28, stdMat(0xe9d7b4)));
    dyn.add(boxMesh(xb - 0.55, xb + 0.55, -0.7, 0.7, -0.55, 0.55, stdMat(0x3a3f47)));
    dyn.add(boxMesh(xb - 0.2, xb + 0.2, 0.7, 0.9, -0.2, 0.2, stdMat(0xc9ced5, { metalness: 0.6 })));
    wireCum = [0];
    for (let i = 1; i < wirePath.length; i++) wireCum.push(wireCum[i - 1] + wirePath[i].distanceTo(wirePath[i - 1]));
    wireL = wireCum[wireCum.length - 1];
    wirePts = makePoints(NW, pointsMat(0.2, circleTex(), 0xffc928));
    dyn.add(wirePts);
    lC.position.set(s / 2 + 1.6, 0, 0); lV.position.set(xb, -0.1, 1.3);
    setLabel(lV, S.lbl.bat, fV(P.V));
  }
  const tm = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), dn = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, -1, 0)), tq = new THREE.Quaternion();
  function update3D(dt: number) {
    if (!plusM || !minusM) return;
    const frac = Math.min(1, M.vc / 24), n = Math.round(NGRID * NGRID * Math.sqrt(frac));
    for (let i = 0; i < NGRID * NGRID; i++) {
      const x = -s / 2 + ((i % NGRID) + 0.5) * (s / NGRID), z = -s / 2 + (Math.floor(i / NGRID) + 0.5) * (s / NGRID), on = i < n ? 1 : 0;
      tm.makeScale(on, on, on).setPosition(x, g / 2 + 0.26, z); plusM.setMatrixAt(i, tm);
      tm.makeScale(on, on, on).setPosition(x, -g / 2 - 0.26, z); minusM.setMatrixAt(i, tm);
    }
    plusM.instanceMatrix.needsUpdate = minusM.instanceMatrix.needsUpdate = true;
    const op = Math.min(1, M.vc / Math.max(1, P.V));
    for (const a of arrows) { (a.line.material as THREE.LineBasicMaterial).opacity = op; (a.cone.material as THREE.MeshBasicMaterial).opacity = op; a.visible = op > 0.02; }
    const al = Math.min(1, M.vc / 3);
    for (const d of dips) { tq.copy(d.q).slerp(dn, al); d.o.quaternion.copy(tq); }
    // elettroni nei fili: in carica escono dall'armatura alta e entrano in quella bassa
    if (wirePts) {
      const sp = (M.I / Math.max(1e-30, P.V / M.R)) * 4;
      wOff = (((wOff + sp * dt) % wireL) + wireL) % wireL;
      const arr = (wirePts.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < NW; i++) {
        const sx = ((i / NW) * wireL + wOff) % wireL;
        let k = 0;
        while (k < wireCum.length - 2 && wireCum[k + 1] < sx) k++;
        const a = wirePath[k], b = wirePath[k + 1], t = (sx - wireCum[k]) / (wireCum[k + 1] - wireCum[k] || 1);
        const vis = Math.abs(M.I) > 1e-3 * (P.V / M.R) && !(k === 3);
        arr[i * 3] = a.x + (b.x - a.x) * t; arr[i * 3 + 1] = a.y + (b.y - a.y) * t; arr[i * 3 + 2] = vis ? 0.2 : 999;
      }
      wirePts.geometry.attributes.position.needsUpdate = true;
    }
    setLabel(lC, 'V = ' + fV(M.vc), 'Q = ' + si(M.Q, 'C', fmt));
  }

  /* ---------- circuito ---------- */
  function drawCircuit() {
    const ch = mode === 'ch';
    let h = '';
    const w = (d: string, c = 'var(--ink)') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`;
    h += w('M150,262V120H300') + w('M150,298V440H700') + w('M300,440V360') + `<circle cx="300" cy="120" r="7" fill="var(--ink)"/><circle cx="300" cy="360" r="7" fill="var(--ink)"/>`;
    h += `<circle cx="380" cy="240" r="7" fill="var(--ink)"/>` + w(ch ? 'M380,240L304,124' : 'M380,240L304,356', 'var(--gate)');
    h += w('M380,240H430') + `<path d="M430,240l10,-16l20,32l20,-32l20,32l20,-32l20,32l20,-32l10,16" fill="none" stroke="var(--ink)" stroke-width="4"/>` + w('M570,240H700V280');
    h += `<path d="M640,280H760" stroke="var(--ink)" stroke-width="7"/><path d="M640,312H760" stroke="var(--ink)" stroke-width="7"/>` + w('M700,312V440');
    h += `<path d="M110,262H190" stroke="var(--ink)" stroke-width="6"/><path d="M128,298H172" stroke="var(--ink)" stroke-width="10"/><text x="70" y="285" text-anchor="middle" style="font-weight:600">${fV(P.V)}</text>`;
    h += `<text x="500" y="200" text-anchor="middle" style="font-weight:600">R = ${si(M.R, 'Ω', fmt)}</text><text x="790" y="304" style="font-weight:600">C = ${si(M.C, 'F', fmt)}</text>`;
    h += `<text x="300" y="96" text-anchor="middle" style="fill:var(--mut)">${S.lbl.bat}</text><text x="300" y="490" text-anchor="middle" style="fill:var(--mut)">${S.lbl.gnd}</text><text x="380" y="290" text-anchor="middle" style="fill:var(--mut)">${S.lbl.sw}</text>`;
    h += `<path d="M700,330C820,340 880,360 880,380" fill="none" stroke="var(--acl)" stroke-width="3" stroke-dasharray="8 6"/><circle cx="880" cy="420" r="42" fill="var(--pan)" stroke="var(--ink)" stroke-width="3"/><text x="880" y="414" text-anchor="middle" style="font:700 26px var(--font-display);fill:var(--ink)">V</text><text x="880" y="444" text-anchor="middle" style="font-weight:700">${fV(M.vc)}</text>`;
    if (Math.abs(M.I) > 1e-3 * (P.V / M.R)) h += `<path d="${ch ? 'M640,240l-18,-11v22z' : 'M586,240l18,-11v22z'}" fill="var(--ok)"/><text x="500" y="292" text-anchor="middle" style="fill:var(--ok);font-weight:700">I = ${si(Math.abs(M.I), 'A', fmt)}</text>`;
    sv.setAttribute('viewBox', '20 50 960 470');
    sv.innerHTML = h;
  }

  /* ---------- grafici ---------- */
  function charts() {
    const vc: [number, number][] = [], ri: [number, number][] = [];
    for (let i = 0; i <= 160; i++) { const t = (8 * i) / 160, v = vcAt(t); vc.push([t, v]); ri.push([t, Math.abs(mode === 'ch' ? P.V - v : v)]); }
    const top = Math.max(P.V, v0, 0.5) * 1.12;
    drawChart($<SVGSVGElement>('c1'), {
      x: [0, 8], y: [0, top], series: [{ pts: ri, color: 'var(--acc2)', width: 2.4 }, { pts: vc, color: 'var(--acc)', width: 3 }],
      xLabel: `${S.axis[0]} (τ = ${si(M.tau, 's', fmt)})`, yLabel: S.axis[1], fx: (v) => fmt(v, 0), fy: (v) => fmt(v, top < 4 ? 1 : 0),
      vlines: [{ x: 1, color: 'var(--mut)', label: '1τ' }, { x: 5, color: 'var(--mut)', label: '5τ' }], hlines: [{ y: P.V, color: 'var(--mut)', label: 'V' }],
      marks: [{ x: Math.min(8, tN), y: M.vc, color: 'var(--acc)' }, { x: Math.min(8, tN), y: Math.abs(M.I) * M.R, color: 'var(--acc2)' }],
      texts: [{ x: 7.9, y: vc[160][1] + top * 0.05, t: S.series[0], color: 'var(--acc)', anchor: 'end' }, { x: 2.2, y: ri[44][1] + top * 0.05, t: S.series[1], color: 'var(--acc2)' }],
    });
    const cols = ['var(--mut)', 'var(--acc2)', 'var(--don)', 'var(--warn)', 'var(--ok)'];
    const qs = MAT.map((_, i) => capOf(i));
    const yl = Math.min(...qs) * 0.1, yh = Math.max(...qs) * 24 * 3;
    drawChart($<SVGSVGElement>('c2'), {
      x: [0.1, 24], y: [yl, yh], xlog: true, ylog: true,
      series: qs.map((c, i) => ({ pts: [[0.1, c * 0.1], [24, c * 24]] as [number, number][], color: cols[i], width: i === P.mat ? 3.5 : 1.6, dash: i === P.mat ? undefined : '5 4' })),
      xLabel: S.axis[2], yLabel: S.axis[3], fx: (v) => fmt(v, v < 1 ? 1 : 0), fy: (v) => si(v, 'C', fmt, 1).replace(/[,.]0+ /, ' '),
      xTicks: [0.1, 1, 10], marks: [{ x: Math.max(0.1, P.V), y: qs[P.mat] * Math.max(0.1, P.V), color: cols[P.mat] }],
      texts: qs.map((c, i) => ({ x: 0.13, y: c * 0.13 * 2.2, t: S.mats[i], color: cols[i] })),
    });
  }

  /* ---------- controlli ---------- */
  const SL = [
    { k: 'lAc', min: -1, max: 3, st: 0.01, f: (v: number) => fmt(10 ** v, 10 ** v < 10 ? 1 : 0) + ' cm²' },
    { k: 'ld', min: -3, max: 1, st: 0.01, f: (v: number) => (10 ** v >= 1 ? fmt(10 ** v, 1) + ' mm' : fmt(10 ** v * 1000, 0) + ' µm') },
  ];
  const PS = [
    { k: 'V', min: 0, max: 24, st: 0.1, f: fV },
    { k: 'lR', min: 1, max: 6, st: 0.01, f: (v: number) => si(10 ** v, 'Ω', fmt) },
    { k: 'sp', min: 0.2, max: 3, st: 0.05, f: (v: number) => fmt(v, 2) + '×' },
  ];
  $('msl').innerHTML = SL.map((s2) => sliderHTML(`${uid}-${s2.k}`, S.sl[s2.k][0], S.sl[s2.k][1])).join('');
  $('psl').innerHTML = PS.map((s2) => sliderHTML(`${uid}-${s2.k}`, S.sl[s2.k][0], S.sl[s2.k][1])).join('');
  $('ex').innerHTML = `<div><div class="sub">${S.matTitle}</div><div class="seg">${S.mats.map((m, i) => `<button class="btn" data-mat="${i}">${m} <small>${fmt(MAT[i].er, MAT[i].er % 1 ? 1 : 0)}</small></button>`).join('')}</div></div>`
    + `<div class="row"><button class="btn" data-r="bch">${S.charge}</button><button class="btn" data-r="bdis">${S.discharge}</button></div>`;
  const sync = () => {
    for (const s2 of [...SL, ...PS]) syncSlider(root, `${uid}-${s2.k}`, s2.min, s2.max, s2.st, P[s2.k], s2.f(P[s2.k]));
    root.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach((b) => b.classList.toggle('pri', +b.dataset.mat! === P.mat));
    $('bch').classList.toggle('pri', mode === 'ch'); $('bdis').classList.toggle('pri', mode === 'dis');
  };
  for (const s2 of [...SL, ...PS]) root.querySelector(`#${uid}-${s2.k}`)!.addEventListener('input', (e) => {
    const old = vcAt(tN);
    P[s2.k] = +(e.target as HTMLInputElement).value;
    if (s2.k !== 'sp') { v0 = old; tN = 0; }
    refresh(s2.k === 'lAc' || s2.k === 'ld');
  });
  root.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach((b) => b.addEventListener('click', () => { restart(); P.mat = +b.dataset.mat!; refresh(true); }));
  $('bch').addEventListener('click', () => { restart(); mode = 'ch'; refresh(); });
  $('bdis').addEventListener('click', () => { restart(); mode = 'dis'; refresh(); });
  $('rst').addEventListener('click', () => { Object.assign(P, DEF); mode = 'ch'; v0 = 0; tN = 0; refresh(true); });

  let lastSt = '';
  function texts() {
    $('big').textContent = si(M.C, 'F', fmt);
    const bd = $('badge'); bd.textContent = S.badge[M.st as keyof typeof S.badge]; bd.style.background = { ch: 'var(--acc)', dis: 'var(--warn)', full: 'var(--ok)', empty: 'var(--mut)' }[M.st]!;
    const kvv = [si(M.tau, 's', fmt), fV(M.vc), si(Math.abs(M.I), 'A', fmt), si(M.Q, 'C', fmt), si(M.E, 'V/m', fmt), si(M.U, 'J', fmt)];
    $('kv').innerHTML = S.kv.map((k, i) => `<div><span>${k}</span><b>${kvv[i]}</b></div>`).join('');
    const t = S.explain({ mode: M.st, C: si(M.C, 'F', fmt), tau: si(M.tau, 's', fmt), vc: fV(M.vc), V: fV(P.V), I: si(Math.abs(M.I), 'A', fmt), Q: si(M.Q, 'C', fmt), mat: S.mats[P.mat], er: fmt(MAT[P.mat].er, MAT[P.mat].er % 1 ? 1 : 0), E: si(M.E, 'V/m', fmt), U: si(M.U, 'J', fmt), pct: fmt((100 * M.vc) / Math.max(P.V, 1e-9), 0) + '%' });
    $('eh').textContent = t[0];
    $('et').innerHTML = t.slice(1).map((x) => `<p>${x}</p>`).join('');
    $('ef').innerHTML = `C = ε<sub>0</sub>·ε<sub>r</sub>·A / d = ${si(M.C, 'F', fmt)}<br>Q = C·V &nbsp;·&nbsp; E = V / d &nbsp;·&nbsp; U = ½·C·V²<br>τ = R·C = ${si(M.tau, 's', fmt)}<br>${lang === 'it' ? 'carica' : 'charge'}: V<sub>C</sub>(t) = V·(1 − e<sup>−t/τ</sup>)<br>${lang === 'it' ? 'scarica' : 'discharge'}: V<sub>C</sub>(t) = V<sub>0</sub>·e<sup>−t/τ</sup>`;
    lastSt = M.st;
  }
  function refresh(rebuild = false) {
    M = model();
    sync(); texts(); charts();
    if (rebuild || !plusM) build3D();
    if (F.view === 1) drawCircuit();
    saveState(KEY, [P]);
  }
  refresh(true);
  F.setView(st ? 0 : 1);
  const ro = new ResizeObserver(() => charts());
  ro.observe($('c1')); ro.observe($('c2'));
  const vis = whenVisible(root);
  let last = performance.now(), acc = 0;
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (vis.visible) {
      if (tN < 8) {
        tN = Math.min(8, tN + dt * 0.8 * P.sp);
        M = model();
        acc += dt;
        if (acc > 0.1 || M.st !== lastSt) { acc = 0; texts(); charts(); if (F.view === 1) drawCircuit(); }
      }
      if (F.view === 0) { update3D(dt); F.render(); }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
