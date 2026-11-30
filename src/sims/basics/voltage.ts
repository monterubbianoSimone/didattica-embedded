import * as THREE from 'three';
import type { Lang } from '../../i18n';
import { makeFormat } from '../core/format';
import { clearGroup, makeLabel, setLabel, stdMat } from '../core/three-kit';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { drawChart, hex, si, vColor } from './chart';
import { makeFrame } from './frame';
import { voltageStrings } from './voltage.strings';

type P3 = [number, number, number];

/** Tensione: il circuito disegnato come un paesaggio di altezze (potenziali). */
export function initVoltage(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = voltageStrings(lang);
  const { fmt } = makeFormat(lang);
  const uid = root.id;
  const DEF = { V: 9, lR1: 3, lR2: 3.3, sp: 1, red: 2, black: 0, closed: 1 };
  const P: Record<string, number> = { ...DEF };
  const KEY = 'de-voltage';
  loadState(KEY, [P]);

  const model = () => {
    const R1 = 10 ** P.lR1, R2 = 10 ** P.lR2, closed = !!P.closed;
    const I = closed ? P.V / (R1 + R2) : 0;
    const VC = closed ? P.V * R2 / (R1 + R2) : P.V;
    const VD = closed ? 0 : P.V;
    return { R1, R2, I, closed, pot: [0, P.V, VC, VD], VC, VD, v1: I * R1, v2: I * R2 };
  };
  let M = model();
  const fV = (v: number) => fmt(v, Math.abs(v) < 10 ? 2 : 1) + ' V';

  const F = makeFrame(root, S.frame, ['3d', 'svg'], [19, 19], (i) => { if (i === 1) drawSchematic(); });
  const { $, st, sv } = F;

  /* ---------- scena 3D ---------- */
  const G = new THREE.Group(), dyn = new THREE.Group();
  const NQ = 34;
  let balls: THREE.InstancedMesh | null = null;
  let path: P3[] = [], cum: number[] = [], L = 1, off = 0;
  const labels: THREE.Sprite[] = [];
  const meter = makeLabel();
  const NODES: [number, number][] = [[-3, 2.5], [-5, -1], [3.5, -2.5], [3, 2.5]];
  if (st) {
    st.scene.add(G);
    G.add(dyn);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), stdMat(0x9aa3ad, { roughness: 0.95, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
    board.rotation.x = -Math.PI / 2;
    G.add(board);
    const grid = new THREE.GridHelper(14, 14, 0x8a929c, 0x8a929c);
    (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.35;
    grid.scale.z = 9 / 14;
    G.add(grid);
    balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 16, 10), stdMat(0xffd34d, { emissive: 0x6a4b00, roughness: 0.35 }), NQ);
    G.add(balls);
    for (let i = 0; i < 4; i++) { const s = makeLabel(); s.scale.multiplyScalar(1.05); labels.push(s); G.add(s); }
    meter.scale.multiplyScalar(1.4);
    G.add(meter);
    G.position.y = -1.6;
  }
  const beam = (a: P3, b: P3, w: number, color: number, g: THREE.Group) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), len = va.distanceTo(vb);
    if (len < 1e-4) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, w, len), stdMat(color, { roughness: 0.45, emissive: color, emissiveIntensity: 0.15 }));
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.lookAt(vb);
    g.add(m);
  };
  const curtain = (a: P3, b: P3, color: number, g: THREE.Group) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([a[0], 0, a[2], b[0], 0, b[2], b[0], b[1], b[2], a[0], 0, a[2], b[0], b[1], b[2], a[0], a[1], a[2]]), 3));
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })));
  };

  function build3D() {
    if (!st) return;
    clearGroup(dyn);
    const V = Math.max(P.V, 1e-6), hs = 5 / Math.max(P.V, 0.5), pot = M.pot, H = (v: number) => v * hs;
    const col = (v: number) => vColor(v / V);
    path = [];
    const add = (p: P3) => { const q = path[path.length - 1]; if (!q || q[0] !== p[0] || q[1] !== p[1] || q[2] !== p[2]) path.push(p); };
    const wire = (pts: [number, number][], v: number) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const a: P3 = [pts[i][0], H(v), pts[i][1]], b: P3 = [pts[i + 1][0], H(v), pts[i + 1][1]];
        beam(a, b, 0.2, col(v), dyn); curtain(a, b, col(v), dyn); add(a); add(b);
      }
    };
    const res = (a2: [number, number], b2: [number, number], v0: number, v1: number) => {
      const n = 10;
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, va = v0 + (v1 - v0) * t0, vb = v0 + (v1 - v0) * t1;
        const a: P3 = [a2[0] + (b2[0] - a2[0]) * t0, H(va), a2[1] + (b2[1] - a2[1]) * t0], b: P3 = [a2[0] + (b2[0] - a2[0]) * t1, H(vb), a2[1] + (b2[1] - a2[1]) * t1];
        beam(a, b, 0.5, col((va + vb) / 2), dyn); curtain(a, b, col((va + vb) / 2), dyn); add(a); add(b);
      }
    };
    // batteria: colonna che solleva le cariche
    const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, Math.max(0.05, H(P.V)), 28), stdMat(0x3a3f47, { roughness: 0.5 }));
    bat.position.set(-5, H(P.V) / 2, 2.5);
    dyn.add(bat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 20), stdMat(0xc9ced5, { metalness: 0.6, roughness: 0.3 }));
    cap.position.set(-5, H(P.V) + 0.12, 2.5);
    dyn.add(cap);
    add([-5, 0, 2.5]); add([-5, H(P.V), 2.5]);
    wire([[-5, 2.5], [-5, -2.5], [-2, -2.5]], pot[1]);
    res([-2, -2.5], [2, -2.5], pot[1], pot[2]);
    wire([[2, -2.5], [5, -2.5], [5, -1.5]], pot[2]);
    res([5, -1.5], [5, 1.5], pot[2], pot[3]);
    wire([[5, 1.5], [5, 2.5], [1, 2.5]], pot[3]);
    // interruttore
    if (M.closed) { beam([1, H(pot[3]), 2.5], [-1, 0, 2.5], 0.2, col(0), dyn); add([-1, 0, 2.5]); }
    else {
      beam([-1, 0, 2.5], [0.5, 1.1, 2.5], 0.18, 0x7d848f, dyn);
    }
    wire([[-1, 2.5], [-5, 2.5]], 0);
    for (const [x, z] of [[1, 2.5], [-1, 2.5]] as [number, number][]) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), stdMat(0x2a2f36));
      s.position.set(x, x > 0 ? H(pot[3]) : 0, z);
      dyn.add(s);
    }
    cum = [0];
    for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]));
    L = cum[cum.length - 1] || 1;
    // nodi e puntali
    NODES.forEach(([x, z], i) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12), stdMat(0xffffff, { roughness: 0.3 }));
      s.position.set(x, H(pot[i]), z);
      dyn.add(s);
      labels[i].position.set(x, H(pot[i]) + 1.0, z);
      setLabel(labels[i], S.nodes[i], fV(pot[i]));
    });
    const probe = (n: number, color: number, dx: number) => {
      const [x, z] = NODES[n], y = H(pot[n]);
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 16), stdMat(color, { roughness: 0.4 }));
      c.rotation.x = Math.PI; c.position.set(x + dx, y + 0.55, z + 0.5);
      dyn.add(c);
      return new THREE.Vector3(x + dx, y + 0.9, z + 0.5);
    };
    const pr = probe(P.red, 0xc94a5c, 0.25), pb = probe(P.black, 0x1d2126, -0.25);
    const mid = pr.clone().add(pb).multiplyScalar(0.5).setY(Math.max(pr.y, pb.y) + 1.6);
    for (const [p, c] of [[pr, 0xc94a5c], [pb, 0x1d2126]] as [THREE.Vector3, number][]) {
      const g = new THREE.BufferGeometry().setFromPoints([p, mid]);
      const l = new THREE.Line(g, new THREE.LineDashedMaterial({ color: c, dashSize: 0.2, gapSize: 0.12 }));
      l.computeLineDistances();
      dyn.add(l);
    }
    meter.position.copy(mid).setY(mid.y + 0.4);
    setLabel(meter, 'V = ' + fV(M.pot[P.red] - M.pot[P.black]), `${S.nodes[P.red]} − ${S.nodes[P.black]}`);
  }
  const tmpM = new THREE.Matrix4();
  function moveBalls(dt: number) {
    if (!balls) return;
    const v = M.closed ? P.sp * Math.max(0.25, Math.min(2.2, 1 + 0.35 * Math.log10(Math.max(M.I, 1e-9) / 1e-3))) : 0;
    off = (off + v * dt * 2) % L;
    for (let i = 0; i < NQ; i++) {
      const s = ((i / NQ) * L + off) % L;
      let lo = 0, hi = cum.length - 1;
      while (hi - lo > 1) { const md = (lo + hi) >> 1; if (cum[md] <= s) lo = md; else hi = md; }
      const a = path[lo], b = path[hi] ?? a, seg = cum[hi] - cum[lo], t = seg > 0 ? (s - cum[lo]) / seg : 0;
      tmpM.makeTranslation(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.3, a[2] + (b[2] - a[2]) * t);
      balls.setMatrixAt(i, tmpM);
    }
    balls.instanceMatrix.needsUpdate = true;
  }

  /* ---------- schema (SVG) ---------- */
  function drawSchematic() {
    const pot = M.pot, V = Math.max(P.V, 1e-6), c = (v: number) => hex(vColor(v / V));
    const zig = (x0: number, y0: number, x1: number, y1: number) => {
      const n = 8, dx = (x1 - x0) / n, dy = (y1 - y0) / n, len = Math.hypot(x1 - x0, y1 - y0), px = -(y1 - y0) / len * 14, py = (x1 - x0) / len * 14;
      let d = `M${x0},${y0}`;
      for (let i = 1; i < n; i++) d += `L${x0 + dx * i + (i % 2 ? px : -px)},${y0 + dy * i + (i % 2 ? py : -py)}`;
      return d + `L${x1},${y1}`;
    };
    const w = (d: string, v: number) => `<path d="${d}" fill="none" stroke="${c(v)}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    let h = '';
    h += w('M150,262V120H380', pot[1]) + w(zig(380, 120, 560, 120), (pot[1] + pot[2]) / 2) + w('M560,120H850V200', pot[2]);
    h += w(zig(850, 200, 850, 360), (pot[2] + pot[3]) / 2) + w('M850,360V440H560', pot[3]) + w('M480,440H150V298', 0);
    h += M.closed ? w('M560,440H480', 0) : `<path d="M480,440L548,402" stroke="var(--gate)" stroke-width="6" stroke-linecap="round"/><circle cx="560" cy="440" r="6" fill="var(--ink)"/>`;
    h += `<circle cx="480" cy="440" r="6" fill="var(--ink)"/>`;
    h += `<path d="M110,262H190" stroke="var(--ink)" stroke-width="6"/><path d="M128,298H172" stroke="var(--ink)" stroke-width="10"/><text x="200" y="258" style="font-weight:700">+</text><text x="200" y="312" style="font-weight:700">−</text>`;
    h += `<text x="70" y="285" text-anchor="middle" style="font-weight:600">${fV(P.V)}</text>`;
    h += `<text x="470" y="96" text-anchor="middle" style="font-weight:600">R1 = ${si(M.R1, 'Ω', fmt)}</text><text x="880" y="285" style="font-weight:600">R2</text><text x="880" y="308">${si(M.R2, 'Ω', fmt)}</text>`;
    h += `<text x="520" y="478" text-anchor="middle" style="fill:var(--mut)">${S.lbl.sw}: ${M.closed ? S.lbl.closed : S.lbl.open}</text>`;
    const NP: [number, number][] = [[300, 440], [250, 120], [700, 120], [700, 440]];
    NP.forEach(([x, y], i) => { h += `<circle cx="${x}" cy="${y}" r="10" fill="var(--bg)" stroke="${c(pot[i])}" stroke-width="4"/><text x="${x}" y="${y + (y < 300 ? -22 : 36)}" text-anchor="middle" style="font-weight:700;fill:${c(pot[i])}">${S.nodes[i]} · ${fV(pot[i])}</text>`; });
    // voltmetro
    const [rx, ry] = NP[P.red], [bx, by] = NP[P.black];
    h += `<path d="M470,300 Q${(470 + rx) / 2},${(300 + ry) / 2 - 30} ${rx},${ry}" fill="none" stroke="var(--acl)" stroke-width="3" stroke-dasharray="8 6"/>`;
    h += `<path d="M530,300 Q${(530 + bx) / 2},${(300 + by) / 2 + 30} ${bx},${by}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-dasharray="8 6"/>`;
    h += `<circle cx="500" cy="285" r="52" fill="var(--pan)" stroke="var(--ink)" stroke-width="3"/><text x="500" y="276" text-anchor="middle" style="font:700 30px var(--font-display);fill:var(--ink)">V</text><text x="500" y="306" text-anchor="middle" style="font-weight:700;font-size:17px">${fV(M.pot[P.red] - M.pot[P.black])}</text>`;
    // corrente
    const I = si(M.I, 'A', fmt);
    h += `<path d="M300,120l-14,-9v18z" fill="var(--ok)"/><path d="M850,410l-9,-14h18z" fill="var(--ok)"/><text x="300" y="160" text-anchor="middle" style="fill:var(--ok);font-weight:600">I = ${I}</text>`;
    sv.setAttribute('viewBox', '20 50 960 460');
    sv.innerHTML = h;
  }

  /* ---------- grafici ---------- */
  function charts() {
    const pot = M.pot, top = Math.max(P.V, 1) * 1.12;
    const prof: [number, number][] = [[0, 0], [0, pot[1]], [8, pot[1]], [12, pot[2]], [16, pot[2]], [19, pot[3]], [24, pot[3]], ...(M.closed ? [[26, 0]] : [[25, pot[3]], [25, 0], [26, 0]]) as [number, number][], [30, 0]];
    const XN = [28, 4, 14, 22];
    drawChart($<SVGSVGElement>('c1'), {
      x: [0, 30], y: [0, top], xTicks: [], series: [{ pts: prof, color: 'var(--acc)', width: 3 }],
      xLabel: S.axis[0], yLabel: S.axis[1], fx: () => '', fy: (v) => fmt(v, top < 4 ? 1 : 0),
      bands: [{ x0: 8, x1: 12, color: 'var(--acc2)', op: 0.12 }, { x0: 16, x1: 19, color: 'var(--acc2)', op: 0.12 }, { x0: 24, x1: 26, color: 'var(--gate)', op: 0.12 }],
      texts: [{ x: 0.5, y: pot[1] * 0.45, t: S.seg[0], color: 'var(--mut)' }, { x: 10, y: top * 0.04, t: S.seg[1], color: 'var(--acc2)', anchor: 'middle' }, { x: 17.5, y: top * 0.04, t: S.seg[2], color: 'var(--acc2)', anchor: 'middle' }, { x: 25, y: top * 0.93, t: S.seg[3], color: 'var(--mut)', anchor: 'middle' },
        ...XN.map((x, i) => ({ x, y: pot[i] + top * 0.05, t: S.nodes[i], color: 'var(--ink)', anchor: 'middle' }))],
      marks: [{ x: XN[P.black], y: pot[P.black], color: 'var(--ink)' }, { x: XN[P.red], y: pot[P.red], color: 'var(--acl)' }],
    });
    const N = 160, R1 = M.R1, rs: [number, number][] = [], r1s: [number, number][] = [];
    for (let i = 0; i <= N; i++) { const R2 = 10 ** (1 + (5 * i) / N); rs.push([R2, (P.V * R2) / (R1 + R2)]); r1s.push([R2, (P.V * R1) / (R1 + R2)]); }
    drawChart($<SVGSVGElement>('c2'), {
      x: [10, 1e6], y: [0, top], xlog: true, series: [{ pts: r1s, color: 'var(--acc2)' }, { pts: rs, color: 'var(--acc)' }],
      xLabel: S.axis[2], yLabel: S.axis[3], fx: (v) => si(v, 'Ω', fmt, 1).replace(/,0+ /, ' ').replace(/\.0+ /, ' '), fy: (v) => fmt(v, top < 4 ? 1 : 0),
      vlines: [{ x: R1, color: 'var(--mut)', label: 'R2 = R1' }],
      marks: [{ x: M.R2, y: (P.V * M.R2) / (R1 + M.R2), color: 'var(--acc)' }, { x: M.R2, y: (P.V * R1) / (R1 + M.R2), color: 'var(--acc2)' }],
      texts: [{ x: 15, y: (P.V * R1) / (R1 + 15) - top * 0.08, t: S.series[0], color: 'var(--acc2)' }, { x: 15, y: (P.V * 15) / (R1 + 15) + top * 0.05, t: S.series[1], color: 'var(--acc)' }],
    });
  }

  /* ---------- controlli ---------- */
  const SL = [
    { k: 'V', min: 0, max: 24, st: 0.1, f: fV },
    { k: 'lR1', min: 1, max: 6, st: 0.01, f: (v: number) => si(10 ** v, 'Ω', fmt), n: 'R1' },
    { k: 'lR2', min: 1, max: 6, st: 0.01, f: (v: number) => si(10 ** v, 'Ω', fmt), n: 'R2' },
  ];
  $('msl').innerHTML = SL.map((s) => sliderHTML(`${uid}-${s.k}`, S.sl[s.n ?? s.k][0], S.sl[s.n ?? s.k][1])).join('');
  $('psl').innerHTML = sliderHTML(`${uid}-sp`, S.sl.sp[0], S.sl.sp[1]);
  $('ex').innerHTML = S.probes.map((p, k) => `<div><div class="sub">${p}</div><div class="seg">${S.nodeNames.map((n, i) => `<button class="btn" data-pr="${k}" data-n="${i}">${n}</button>`).join('')}</div></div>`).join('')
    + `<div class="row"><button class="btn" data-r="swb"></button></div>`
    + `<div><div class="sub">${S.presetsTitle}</div><div class="row">${S.presets.map((p, i) => `<button class="btn" data-pre="${i}">${p}</button>`).join('')}</div></div>`;
  const sync = () => {
    for (const s of SL) syncSlider(root, `${uid}-${s.k}`, s.min, s.max, s.st, P[s.k], s.f(P[s.k]));
    syncSlider(root, `${uid}-sp`, 0, 3, 0.05, P.sp, fmt(P.sp, 2) + '×');
    root.querySelectorAll<HTMLButtonElement>('[data-pr]').forEach((b) => b.classList.toggle('pri', +b.dataset.n! === (b.dataset.pr === '0' ? P.red : P.black)));
    $('swb').textContent = S.sw(!!P.closed);
  };
  for (const s of [...SL, { k: 'sp' }]) root.querySelector(`#${uid}-${s.k}`)!.addEventListener('input', (e) => { P[s.k] = +(e.target as HTMLInputElement).value; refresh(); });
  root.querySelectorAll<HTMLButtonElement>('[data-pr]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.pr === '0') P.red = +b.dataset.n!; else P.black = +b.dataset.n!; refresh(); }));
  $('swb').addEventListener('click', () => { P.closed = P.closed ? 0 : 1; refresh(); });
  root.querySelectorAll<HTMLButtonElement>('[data-pre]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.pre!;
    Object.assign(P, [{ V: 1.5, lR1: 2, lR2: 2, closed: 1 }, { V: 5, lR1: 3, lR2: 3, closed: 1 }, { V: 5, lR1: 3, lR2: Math.log10(2000), red: 2, black: 0, closed: 1 }, { V: 9, lR1: 3, lR2: 3.3, closed: 1 }][k]);
    refresh();
  }));
  $('rst').addEventListener('click', () => { Object.assign(P, DEF); refresh(); });

  function texts() {
    const read = M.pot[P.red] - M.pot[P.black];
    $('big').textContent = fV(read);
    const bd = $('badge'); bd.textContent = M.closed ? S.badge.closed : S.badge.open; bd.style.background = M.closed ? 'var(--ok)' : 'var(--warn)';
    const kvv = [si(M.I, 'A', fmt), fV(M.v1), fV(M.v2), fV(M.VC), si(M.I * P.V, 'W', fmt)];
    $('kv').innerHTML = S.kv.map((k, i) => `<div><span>${k}</span><b>${kvv[i]}</b></div>`).join('');
    const t = S.explain({ closed: M.closed, red: S.nodes[P.red], black: S.nodes[P.black], read: fV(read), V: fV(P.V), I: si(M.I, 'A', fmt), v1: fV(M.v1), v2: fV(M.v2), same: P.red === P.black });
    $('eh').textContent = t[0];
    $('et').innerHTML = t.slice(1).map((x) => `<p>${x}</p>`).join('');
    $('ef').innerHTML = `I = V<sub>bat</sub> / (R<sub>1</sub> + R<sub>2</sub>) = ${si(M.I, 'A', fmt)}<br>V<sub>R1</sub> = R<sub>1</sub>·I = ${fV(M.v1)} &nbsp; V<sub>R2</sub> = R<sub>2</sub>·I = ${fV(M.v2)}<br>V<sub>C</sub> = V<sub>bat</sub>·R<sub>2</sub> / (R<sub>1</sub> + R<sub>2</sub>)<br>V<sub>AB</sub> = V<sub>A</sub> − V<sub>B</sub> &nbsp;·&nbsp; 1 V = 1 J/C`;
  }
  function refresh() {
    M = model();
    sync(); texts(); build3D(); charts();
    if (F.view === 1) drawSchematic();
    saveState(KEY, [P]);
  }
  refresh();
  F.setView(st ? 0 : 1);
  const ro = new ResizeObserver(() => charts());
  ro.observe($('c1')); ro.observe($('c2'));
  const vis = whenVisible(root);
  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (vis.visible && F.view === 0) { moveBalls(dt); F.render(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
