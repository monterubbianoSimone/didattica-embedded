import * as THREE from 'three';
import type { Lang } from '../../i18n';
import { makeFormat } from '../core/format';
import { makeLabel, makePoints, makeStage, setLabel, stdMat, type Stage3D } from '../core/three-kit';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { diamond, type V3 } from '../lattice/lattice';
import { bondsStrings } from './strings';

/* ---------- dati ---------- */
interface El { s: string; Z: number; N: number; sh: number[] }
const ELS: El[] = [
  { s: 'H', Z: 1, N: 0, sh: [1] }, { s: 'B', Z: 5, N: 6, sh: [2, 3] }, { s: 'C', Z: 6, N: 6, sh: [2, 4] }, { s: 'N', Z: 7, N: 7, sh: [2, 5] },
  { s: 'O', Z: 8, N: 8, sh: [2, 6] }, { s: 'Na', Z: 11, N: 12, sh: [2, 8, 1] }, { s: 'Al', Z: 13, N: 14, sh: [2, 8, 3] }, { s: 'Si', Z: 14, N: 14, sh: [2, 8, 4] },
  { s: 'P', Z: 15, N: 16, sh: [2, 8, 5] }, { s: 'Cl', Z: 17, N: 18, sh: [2, 8, 7] }, { s: 'Ga', Z: 31, N: 38, sh: [2, 8, 18, 3] }, { s: 'Ge', Z: 32, N: 42, sh: [2, 8, 18, 4] },
  { s: 'As', Z: 33, N: 42, sh: [2, 8, 18, 5] }, { s: 'Sb', Z: 51, N: 70, sh: [2, 8, 18, 18, 5] },
];
/** Legami covalenti: lunghezza [nm] ed energia [eV] (valori tipici). */
const PAIRS = [
  { s: 'H', r0: 0.074, De: 4.52, col: 0xdfe6ee, core: 0.26, stubs: 0 },
  { s: 'C', r0: 0.154, De: 3.61, col: 0x4a4f57, core: 0.42, stubs: 3 },
  { s: 'Si', r0: 0.235, De: 2.34, col: 0x9aa3b2, core: 0.5, stubs: 3 },
  { s: 'Ge', r0: 0.245, De: 1.95, col: 0x8f9c86, core: 0.54, stubs: 3 },
];
const morse = (d: number, r0: number, De: number) => { const a = 1.9 / r0, e = 1 - Math.exp(-a * (d - r0)); return De * (e * e - 1); };

/* ---------- bande del silicio in funzione della distanza tra atomi vicini (modello qualitativo) ---------- */
const R0 = 0.235, RC = 0.36, ES = -12, EP = -5, WC = 5.6;
function bands(r: number) {
  if (r >= RC) {
    const w = Math.exp(-(r - RC) / 0.07), ws = WC * w, wp = WC * 1.5 * w;
    return { lo: [ES - ws / 2, ES + ws / 2] as [number, number], hi: [EP - wp / 2, EP + wp / 2] as [number, number], mixed: false };
  }
  const X = ES + WC / 2, f = 1 + (RC - r) / 0.25, gap = 1.12 * Math.max(0, (RC - r) / (RC - R0)) ** 1.2, mid = X - (RC - r) * 10;
  return { lo: [mid - gap / 2 - WC * f, mid - gap / 2] as [number, number], hi: [mid + gap / 2, mid + gap / 2 + WC * 1.5 * f] as [number, number], mixed: true };
}
const gapOf = (r: number) => { const b = bands(r); return Math.max(0, b.hi[0] - b.lo[1]); };

export function initBonds(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = bondsStrings(lang);
  const { fmt } = makeFormat(lang);
  const $ = <E extends Element = HTMLElement>(r: string) => root.querySelector(`[data-r="${r}"]`) as E;
  const uid = root.id;

  const DEF = { el: 7, val: 0, speed: 1, pair: 2, d: 1, N: 17, r: 0.235 };
  const P: Record<string, number> = { ...DEF };
  const KEY = 'de-bonds';
  loadState(KEY, [P]);
  let tab: 'atom' | 'bond' | 'crystal' = (root.dataset.tab as 'atom') || 'atom';
  let paused = false;

  /* ---------- scena ---------- */
  const cv = $<HTMLCanvasElement>('cv'), stage = $('stage');
  const st: Stage3D | null = makeStage(cv);
  const gAtom = new THREE.Group(), gBond = new THREE.Group(), gCry = new THREE.Group();
  if (st) st.scene.add(gAtom, gBond, gCry);
  const sph = (r: number, seg = 16) => new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2));
  const matE = new THREE.MeshStandardMaterial({ color: 0xffc928, emissive: 0x6a4500, roughness: 0.35 });
  const matInner = new THREE.MeshStandardMaterial({ color: 0x8fb0ff, emissive: 0x1a2a66, roughness: 0.4 });
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- atomo ---------- */
  let shells: { R: number; n: number; val: boolean; q: THREE.Quaternion; ring: THREE.LineLoop }[] = [];
  let eMeshA: THREE.InstancedMesh | null = null, outerR = 4;
  function buildAtom() {
    gAtom.clear();
    const el = ELS[P.el], A = el.Z + el.N, Rn = 0.2 * Math.cbrt(A) + 0.12;
    seed = 7 + P.el;
    const nuc = new THREE.InstancedMesh(sph(0.17, 14), new THREE.MeshStandardMaterial({ roughness: 0.5 }), A);
    const red = new THREE.Color(0xd9534f), grey = new THREE.Color(0xa7adb6), tmp = new THREE.Object3D();
    const kinds = Array.from({ length: A }, (_, i) => i < el.Z);
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    for (let i = 0; i < A; i++) {
      // punti distribuiti nella sfera del nucleo (spirale di Fibonacci a strati)
      const t = (i + 0.5) / A, rr = Rn * Math.cbrt(t), phi = i * 2.399963, z = 1 - 2 * ((i * 0.618034) % 1);
      const s = Math.sqrt(1 - z * z);
      tmp.position.set(rr * s * Math.cos(phi), rr * z, rr * s * Math.sin(phi));
      tmp.updateMatrix();
      nuc.setMatrixAt(i, tmp.matrix);
      nuc.setColorAt(i, kinds[i] ? red : grey);
    }
    gAtom.add(nuc);
    shells = [];
    const n = el.sh.length;
    el.sh.forEach((cnt, k) => {
      const R = Rn + 0.9 + k * 0.85, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.65 * k + 0.35, 0, 0.9 * k));
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; pts.push(new THREE.Vector3(R * Math.cos(a), 0, R * Math.sin(a)).applyQuaternion(q)); }
      const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: k === n - 1 ? 0xe2b44f : 0x8fa3c8, transparent: true, opacity: 0.55 }));
      gAtom.add(ring);
      shells.push({ R, n: cnt, val: k === n - 1, q, ring });
      outerR = R;
    });
    const tot = el.sh.reduce((a, b) => a + b, 0);
    eMeshA = new THREE.InstancedMesh(sph(0.13), matE, tot);
    eMeshA.setColorAt(0, new THREE.Color(0xffffff));
    gAtom.add(eMeshA);
    const lbl = makeLabel();
    setLabel(lbl, `${el.s}  Z = ${el.Z}`);
    lbl.position.set(0, outerR + 0.9, 0);
    gAtom.add(lbl);
  }
  let tA = 0;
  function animAtom(dt: number) {
    if (!eMeshA) return;
    tA += dt * P.speed;
    const tmp = new THREE.Object3D(), yel = new THREE.Color(0xffc928), blue = new THREE.Color(0x8fb0ff);
    let i = 0;
    shells.forEach((sh, k) => {
      sh.ring.visible = sh.val || !P.val;
      for (let j = 0; j < sh.n; j++) {
        const a = (j / sh.n) * Math.PI * 2 + tA * (1.4 / (k + 1));
        tmp.position.set(sh.R * Math.cos(a), 0, sh.R * Math.sin(a)).applyQuaternion(sh.q);
        tmp.scale.setScalar(sh.val || !P.val ? 1 : 0);
        tmp.updateMatrix();
        eMeshA!.setMatrixAt(i, tmp.matrix);
        eMeshA!.setColorAt(i, sh.val ? yel : blue);
        i++;
      }
    });
    eMeshA.instanceMatrix.needsUpdate = true;
    if (eMeshA.instanceColor) eMeshA.instanceColor.needsUpdate = true;
  }

  /* ---------- legame ---------- */
  const SC = 2.2; // lunghezza di legame in unità di scena
  let cloud: THREE.Points | null = null, pairE: THREE.Mesh[] = [], cores: THREE.Mesh[] = [], stubs: THREE.Group | null = null;
  let cloudPts: V3[] = [], cloudKey = '';
  const pe: { p: THREE.Vector3; target: THREE.Vector3; t: number }[] = [];
  function buildBond() {
    gBond.clear();
    const pr = PAIRS[P.pair], D = SC * P.d;
    cores = [-1, 1].map((sgn) => {
      const m = new THREE.Mesh(sph(pr.core, 28), stdMat(pr.col, { roughness: 0.45 }));
      m.position.set((sgn * D) / 2, 0, 0);
      gBond.add(m);
      return m;
    });
    stubs = new THREE.Group();
    gBond.add(stubs);
    if (pr.stubs) {
      const ang = (109.47 * Math.PI) / 180;
      for (const sgn of [-1, 1]) for (let k = 0; k < 3; k++) {
        const ph = (k * 2 * Math.PI) / 3 + (sgn > 0 ? Math.PI / 3 : 0);
        const dir = new THREE.Vector3(-sgn * Math.cos(Math.PI - ang), Math.sin(ang) * Math.cos(ph), Math.sin(ang) * Math.sin(ph)).normalize();
        dir.x = -Math.abs(dir.x) * sgn;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8), new THREE.MeshStandardMaterial({ color: 0xb9c0cc, transparent: true, opacity: 0.6 }));
        const base = new THREE.Vector3((sgn * D) / 2, 0, 0), mid = base.clone().add(dir.clone().multiplyScalar(pr.core + 0.5));
        c.position.copy(mid);
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        stubs.add(c);
        const e = new THREE.Mesh(sph(0.1), matE);
        e.position.copy(base.clone().add(dir.clone().multiplyScalar(pr.core + 0.75)));
        stubs.add(e);
      }
    }
    // nuvola della coppia condivisa: |ψA + ψB|² con orbitali esponenziali
    const key = [P.pair, P.d.toFixed(3)].join();
    if (key !== cloudKey) {
      cloudKey = key;
      cloudPts = [];
      const al = 0.62, A: V3 = [-D / 2, 0, 0], B: V3 = [D / 2, 0, 0], bonded = P.d < 2.2;
      const psi = (p: V3, c: V3) => Math.exp(-Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) / al);
      const fmax = bonded ? (1 + psi(A, B)) ** 2 : 1;
      let guard = 0;
      while (cloudPts.length < 1400 && guard++ < 200000) {
        const p: V3 = [(Math.random() - 0.5) * (D + 5), (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5];
        const v = bonded ? (psi(p, A) + psi(p, B)) ** 2 : Math.max(psi(p, A), psi(p, B)) ** 2;
        if (Math.random() * fmax < v) cloudPts.push(p);
      }
    }
    cloud = makePoints(cloudPts.length, new THREE.PointsMaterial({ color: 0x4f7dff, size: 0.12, transparent: true, opacity: 0.6, depthWrite: false }));
    const pa = cloud.geometry.attributes.position as THREE.BufferAttribute;
    cloudPts.forEach((p, i) => pa.setXYZ(i, p[0], p[1], p[2]));
    pa.needsUpdate = true;
    gBond.add(cloud);
    pairE = [0, 1].map(() => { const m = new THREE.Mesh(sph(0.15), matE); gBond.add(m); return m; });
    if (!pe.length) for (let i = 0; i < 2; i++) pe.push({ p: new THREE.Vector3(), target: new THREE.Vector3(), t: 0 });
    pe.forEach((x, i) => { x.p.set(((i ? 1 : -1) * D) / 2, 0.6, 0); x.t = 0; });
  }
  function animBond(dt: number) {
    if (!cloudPts.length) return;
    const bonded = P.d < 2.2;
    pe.forEach((x, i) => {
      x.t -= dt * P.speed;
      if (x.t <= 0) {
        x.t = 0.22;
        for (let k = 0; k < 20; k++) {
          const c = cloudPts[Math.floor(Math.random() * cloudPts.length)];
          if (bonded || (i === 0 ? c[0] < 0 : c[0] > 0)) { x.target.set(c[0], c[1], c[2]); break; }
        }
      }
      x.p.lerp(x.target, Math.min(1, dt * 9 * P.speed));
      pairE[i].position.copy(x.p);
    });
  }

  /* ---------- cristallo ---------- */
  const G = diamond(3, 3.0);
  const center = (() => {
    let best = 0, bd = Infinity;
    G.atoms.forEach((p, i) => { if (G.atomBonds[i].length === 4) { const d = Math.hypot(...p); if (d < bd) { bd = d; best = i; } } });
    return best;
  })();
  // ordine di crescita: per numero di legami di distanza dall'atomo centrale, poi per distanza
  const order = (() => {
    const hop = new Array(G.atoms.length).fill(Infinity);
    hop[center] = 0;
    const q = [center];
    while (q.length) {
      const a = q.shift()!;
      for (const b of G.atomBonds[a]) { const bb = G.bonds[b], o = bb.a === a ? bb.b : bb.a; if (hop[o] === Infinity) { hop[o] = hop[a] + 1; q.push(o); } }
    }
    const c = G.atoms[center];
    return G.atoms.map((_, i) => i).filter((i) => hop[i] < Infinity).sort((x, y) => hop[x] - hop[y] || Math.hypot(G.atoms[x][0] - c[0], G.atoms[x][1] - c[1], G.atoms[x][2] - c[2]) - Math.hypot(G.atoms[y][0] - c[0], G.atoms[y][1] - c[1], G.atoms[y][2] - c[2]));
  })();
  const NMAX = Math.min(100, order.length);
  let cAtoms: THREE.InstancedMesh, cBonds: THREE.InstancedMesh, cE: THREE.InstancedMesh, angLbl: THREE.Sprite;
  function initCrystal() {
    cAtoms = new THREE.InstancedMesh(sph(0.4, 22), stdMat(0x9aa3b2, { roughness: 0.45 }), NMAX);
    cBonds = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), new THREE.MeshStandardMaterial({ color: 0xb9c0cc, transparent: true, opacity: 0.7 }), G.bonds.length);
    cE = new THREE.InstancedMesh(sph(0.1), matE, NMAX * 4);
    angLbl = makeLabel();
    angLbl.scale.set(1.5, 0.5, 1);
    setLabel(angLbl, '109,5°'.replace(',', lang === 'it' ? ',' : '.'));
    gCry.add(cAtoms, cBonds, cE, angLbl);
  }
  function updCrystal() {
    const N = Math.min(NMAX, Math.round(P.N)), shown = new Set(order.slice(0, N)), c = G.atoms[center];
    const k = Math.max(0.8, Math.min(2.4, P.r / R0)), pos = (i: number) => new THREE.Vector3((G.atoms[i][0] - c[0]) * k, (G.atoms[i][1] - c[1]) * k, (G.atoms[i][2] - c[2]) * k);
    const blend = Math.max(0, Math.min(1, (0.5 - P.r) / 0.2)); // 0 = atomi isolati, 1 = legati
    const tmp = new THREE.Object3D();
    order.slice(0, NMAX).forEach((a, i) => {
      tmp.position.copy(pos(a)); tmp.scale.setScalar(i < N ? 1 : 0); tmp.quaternion.identity(); tmp.updateMatrix();
      cAtoms.setMatrixAt(i, tmp.matrix);
    });
    cAtoms.instanceMatrix.needsUpdate = true;
    let ei = 0;
    G.bonds.forEach((b, i) => {
      const ok = shown.has(b.a) && shown.has(b.b);
      const A = pos(b.a), B = pos(b.b), mid = A.clone().add(B).multiplyScalar(0.5), dir = B.clone().sub(A), len = dir.length();
      tmp.position.copy(mid); tmp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      if (ok && blend > 0.02) tmp.scale.set(1, len * blend, 1); else tmp.scale.setScalar(0);
      tmp.updateMatrix();
      cBonds.setMatrixAt(i, tmp.matrix);
    });
    cBonds.instanceMatrix.needsUpdate = true;
    // 4 elettroni di valenza per atomo: verso ciascun vicino; se il vicino c'è e gli atomi sono legati, la coppia sta a metà legame
    for (const a of order.slice(0, N)) {
      for (const bi of G.atomBonds[a]) {
        const b = G.bonds[bi], o = b.a === a ? b.b : b.a, A = pos(a), O = pos(o), u = O.clone().sub(A).normalize(), L = A.distanceTo(O);
        const free = A.clone().add(u.clone().multiplyScalar(0.62));
        const inBond = A.clone().add(u.clone().multiplyScalar(L / 2 - 0.16 * (a < o ? 1 : -1)));
        const p = shown.has(o) ? free.lerp(inBond, blend) : A.clone().add(u.clone().multiplyScalar(0.62 + 0.2 * blend));
        tmp.position.copy(p); tmp.scale.setScalar(1); tmp.quaternion.identity(); tmp.updateMatrix();
        if (ei < NMAX * 4) cE.setMatrixAt(ei++, tmp.matrix);
      }
      for (let k2 = G.atomBonds[a].length; k2 < 4; k2++) { tmp.scale.setScalar(0); tmp.updateMatrix(); if (ei < NMAX * 4) cE.setMatrixAt(ei++, tmp.matrix); }
    }
    while (ei < NMAX * 4) { tmp.position.set(0, -99, 0); tmp.scale.setScalar(0); tmp.updateMatrix(); cE.setMatrixAt(ei++, tmp.matrix); }
    cE.instanceMatrix.needsUpdate = true;
    angLbl.visible = N >= 5 && N <= 17 && P.r < 0.45;
    angLbl.position.set(0, 1.25 * k, 0);
  }

  /* ---------- controlli ---------- */
  const PSL: Record<string, { k: string; min: number; max: number; st: number; f: (v: number) => string }[]> = {
    atom: [{ k: 'speed', min: 0, max: 3, st: 0.05, f: (v) => fmt(v, 2) + '×' }],
    bond: [{ k: 'd', min: 0.65, max: 4, st: 0.01, f: (v) => fmt(v * PAIRS[P.pair].r0, 3) + ' nm' }, { k: 'speed', min: 0, max: 3, st: 0.05, f: (v) => fmt(v, 2) + '×' }],
    crystal: [{ k: 'N', min: 1, max: NMAX, st: 1, f: (v) => fmt(v, 0) }, { k: 'r', min: 0.18, max: 0.8, st: 0.005, f: (v) => fmt(v, 3) + ' nm' }],
  };
  function renderControls() {
    const box = $('ctl');
    let h = '';
    if (tab === 'atom') {
      h += `<div><div class="sub">${S.elementTitle}</div><div class="seg el">${ELS.map((e, i) => `<button class="btn${i === P.el ? ' pri' : ''}" data-el="${i}">${e.s}</button>`).join('')}</div></div>`;
      h += `<div class="row"><button class="btn" data-r="vo">${S.valOnly(!!P.val)}</button></div>`;
    } else if (tab === 'bond') {
      h += `<div><div class="sub">${S.pairTitle}</div><div class="seg">${PAIRS.map((p, i) => `<button class="btn${i === P.pair ? ' pri' : ''}" data-pair="${i}">${p.s}–${p.s}</button>`).join('')}</div></div>`;
      h += `<div><div class="sub">${S.presetsTitle}</div><div class="row">${S.bondPresets.map((t, i) => `<button class="btn" data-bp="${i}">${t}</button>`).join('')}</div></div>`;
    } else {
      h += `<div><div class="sub">${S.presetsTitle}</div><div class="row">${S.crystalPresets.map((t, i) => `<button class="btn" data-cp="${i}">${t}</button>`).join('')}</div></div>`;
    }
    h += `<div>${PSL[tab].map((s) => sliderHTML(`${uid}-${s.k}`, S.params[s.k][0], S.params[s.k][1])).join('')}</div>`;
    box.innerHTML = h;
    box.querySelectorAll<HTMLButtonElement>('[data-el]').forEach((b) => b.addEventListener('click', () => { P.el = +b.dataset.el!; buildAtom(); renderControls(); refresh(); }));
    box.querySelectorAll<HTMLButtonElement>('[data-pair]').forEach((b) => b.addEventListener('click', () => { P.pair = +b.dataset.pair!; renderControls(); refresh(true); }));
    box.querySelectorAll<HTMLButtonElement>('[data-bp]').forEach((b) => b.addEventListener('click', () => { P.d = [3.6, 1, 0.72][+b.dataset.bp!]; refresh(true); }));
    box.querySelectorAll<HTMLButtonElement>('[data-cp]').forEach((b) => b.addEventListener('click', () => { P.r = [0.7, 0.235, 0.2][+b.dataset.cp!]; refresh(); }));
    box.querySelector('[data-r="vo"]')?.addEventListener('click', () => { P.val = P.val ? 0 : 1; renderControls(); refresh(); });
    PSL[tab].forEach((s) => box.querySelector(`#${uid}-${s.k}`)!.addEventListener('input', (e) => { P[s.k] = +(e.target as HTMLInputElement).value; refresh(s.k === 'd'); }));
  }
  const tabs: Record<string, HTMLElement> = { atom: $('t-atom'), bond: $('t-bond'), crystal: $('t-crystal') };
  function setTab(t: typeof tab) {
    tab = t;
    for (const k in tabs) tabs[k].setAttribute('aria-selected', String(k === t));
    gAtom.visible = t === 'atom'; gBond.visible = t === 'bond'; gCry.visible = t === 'crystal';
    $('cap').textContent = st ? S.caps[t] : S.noGL;
    renderControls();
    if (st) {
      st.orb.tx = 0; st.orb.ty = 0;
      st.orb.rad = t === 'atom' ? outerR * 4.2 + 2 : t === 'bond' ? 15 : 19;
      st.place();
    }
    refresh(t === 'bond');
  }
  for (const k in tabs) tabs[k].addEventListener('click', () => setTab(k as typeof tab));
  $('pz').addEventListener('click', () => { paused = !paused; $('pz').textContent = S.pause(paused); });
  $('rv').addEventListener('click', () => { if (st) { st.reset(); st.orb.rad = tab === 'atom' ? outerR * 4.2 + 2 : tab === 'bond' ? 15 : 19; st.place(); } });

  /* ---------- grafici ---------- */
  const fig1 = $<SVGSVGElement>('f1'), fig2 = $<SVGSVGElement>('f2');
  function lewis(svg: SVGSVGElement, syms: string[], dots: number[], shared: boolean, sep: number) {
    const W = svg.clientWidth, H = svg.clientHeight;
    if (!W) return;
    let h = '';
    const cy = H / 2, gapX = Math.min(170, W / 3.2) * sep, xs = syms.length === 1 ? [W / 2] : [W / 2 - gapX / 2, W / 2 + gapX / 2];
    const dotAt = (x: number, y: number, col = 'var(--e)') => `<circle cx="${x}" cy="${y}" r="6" fill="${col}" stroke="#6a4b00" stroke-width="1"/>`;
    syms.forEach((s, k) => {
      const x = xs[k];
      h += `<text x="${x}" y="${cy + 16}" text-anchor="middle" style="font:700 46px var(--font-display);fill:var(--ink)">${s}</text>`;
      // posizioni dei punti: destra, sopra, sinistra, sotto (a coppie come nei libri)
      const slots: [number, number][] = [[x + 44, cy - 7], [x + 44, cy + 9], [x - 7, cy - 42], [x + 9, cy - 42], [x - 44, cy - 7], [x - 44, cy + 9], [x - 7, cy + 40], [x + 9, cy + 40]];
      const n = dots[k];
      const orderS = syms.length === 2 && shared ? (k === 0 ? [0, 2, 6, 4, 3, 7, 5, 1] : [4, 2, 6, 0, 3, 7, 1, 5]) : [0, 2, 4, 6, 1, 3, 5, 7];
      for (let i = 0; i < n; i++) {
        let [px, py] = slots[orderS[i]];
        if (shared && i === 0) { px = W / 2 + (k === 0 ? -7 : 7); py = cy + 2; }
        h += dotAt(px, py);
      }
    });
    if (shared) h += `<ellipse cx="${W / 2}" cy="${cy + 2}" rx="26" ry="18" fill="none" stroke="var(--acc)" stroke-width="2" stroke-dasharray="4 3"/><text x="${W / 2}" y="${cy + 70}" text-anchor="middle" class="lbl" style="fill:var(--acc);font-weight:600">${S.lab.shared}</text>`;
    svg.innerHTML = h;
  }
  function shellsChart() {
    const W = fig2.clientWidth, H = fig2.clientHeight;
    if (!W) return;
    const el = ELS[P.el], n = el.sh.length, m = { l: 92, r: 16, t: 24, b: 24 };
    let h = '';
    el.sh.forEach((cnt, k) => {
      // livelli più fitti verso l'esterno (energia ∝ −1/n²)
      const y = m.t + 18 + (H - m.t - m.b - 18) * (1 / (k + 1) ** 2); // E ∝ −1/n²: i gusci interni in basso
      const val = k === n - 1;
      h += `<path d="M${m.l},${y}H${W - m.r}" stroke="${val ? 'var(--acc2)' : 'var(--mut)'}" stroke-width="${val ? 2.5 : 1.5}"/><text x="${m.l - 8}" y="${y + 4}" text-anchor="end" style="${val ? 'font-weight:700' : 'fill:var(--mut)'}">n = ${k + 1} · ${cnt}</text>`;
      const sp = Math.min(18, (W - m.l - m.r - 20) / Math.max(cnt, 1));
      for (let i = 0; i < cnt; i++) h += `<circle cx="${m.l + 14 + i * sp}" cy="${y - 9}" r="${Math.min(6, sp / 2 - 1)}" fill="${val ? 'var(--e)' : '#8fb0ff'}" stroke="${val ? '#6a4b00' : '#2b4a9e'}" stroke-width=".8"/>`;
    });
    h += `<text x="${W - m.r}" y="${H - 6}" text-anchor="end" style="fill:var(--mut)">↓ ${lang === 'it' ? 'più legati al nucleo' : 'more tightly bound'}</text><text x="${W - m.r}" y="${14}" text-anchor="end" style="fill:var(--mut)">↑ ${lang === 'it' ? 'più liberi' : 'freer'}</text>`;
    fig2.innerHTML = h;
  }
  function morseChart() {
    const W = fig1.clientWidth, H = fig1.clientHeight;
    if (!W) return;
    const pr = PAIRS[P.pair], m = { l: 52, r: 16, t: 22, b: 36 }, x0 = 0.6 * pr.r0, x1 = 4 * pr.r0, y0 = -pr.De * 1.15, y1 = pr.De * 0.9;
    const X = (d: number) => m.l + ((d - x0) / (x1 - x0)) * (W - m.l - m.r), Y = (e: number) => m.t + ((y1 - Math.max(y0, Math.min(y1, e))) / (y1 - y0)) * (H - m.t - m.b);
    let h = `<path d="M${m.l},${Y(0)}H${W - m.r}" stroke="var(--ink)"/>`;
    for (let e = Math.ceil(y0); e <= y1; e += 1) h += `<text x="${m.l - 6}" y="${Y(e) + 4}" text-anchor="end">${fmt(e, 0)}</text>`;
    const xs = pr.r0 < 0.1 ? 0.05 : 0.2;
    for (let d = Math.ceil(x0 / xs) * xs; d <= x1; d += xs) h += `<text x="${X(d)}" y="${H - m.b + 18}" text-anchor="middle">${fmt(d, 2)}</text>`;
    h += `<path d="M${m.l},${m.t}V${H - m.b}H${W - m.r}" fill="none" stroke="var(--ink)"/><text x="${W - m.r}" y="${H - 4}" text-anchor="end" style="fill:var(--mut)">${S.axBond[0]}</text><text x="${m.l}" y="${m.t - 8}" style="fill:var(--mut)">${S.axBond[1]}</text>`;
    h += `<path d="${Array.from({ length: 200 }, (_, i) => { const d = x0 + ((x1 - x0) * i) / 199; return (i ? 'L' : 'M') + X(d).toFixed(1) + ',' + Y(morse(d, pr.r0, pr.De)).toFixed(1); }).join('')}" fill="none" stroke="var(--acc)" stroke-width="3"/>`;
    h += `<path d="M${X(pr.r0)},${Y(-pr.De)}V${Y(0)}" stroke="var(--fld)" stroke-width="2"/><text x="${X(pr.r0) + 6}" y="${(Y(-pr.De) + Y(0)) / 2}" class="lbl" style="fill:var(--fld);font-weight:600">${S.lab.De}: ${fmt(pr.De, 2)} eV</text>`;
    h += `<path d="M${X(pr.r0)},${Y(-pr.De)}V${H - m.b}" stroke="var(--mut)" stroke-dasharray="3 4"/><text x="${X(pr.r0) + 6}" y="${H - m.b - 8}" class="lbl" style="fill:var(--mut)">${S.lab.r0}: ${fmt(pr.r0, 3)} nm</text>`;
    h += `<text x="${X(x0) + 8}" y="${m.t + 14}" class="lbl" style="fill:var(--mut)">${S.lab.rep}</text><text x="${W - m.r - 8}" y="${Y(0) - 8}" text-anchor="end" class="lbl" style="fill:var(--mut)">${S.lab.att}</text>`;
    const d = P.d * pr.r0;
    h += `<circle cx="${X(d)}" cy="${Y(morse(d, pr.r0, pr.De))}" r="7" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/>`;
    fig1.innerHTML = h;
  }
  function bandChart() {
    const W = fig1.clientWidth, H = fig1.clientHeight;
    if (!W) return;
    const m = { l: 52, r: 16, t: 22, b: 36 }, x0 = 0.18, x1 = 0.8, y0 = -22, y1 = 4;
    const X = (r: number) => m.l + ((r - x0) / (x1 - x0)) * (W - m.l - m.r), Y = (e: number) => m.t + ((y1 - e) / (y1 - y0)) * (H - m.t - m.b);
    const rs = Array.from({ length: 161 }, (_, i) => x0 + ((x1 - x0) * i) / 160);
    const area = (f: (b: ReturnType<typeof bands>) => [number, number], col: string) =>
      `<path d="M${rs.map((r) => X(r).toFixed(1) + ',' + Y(f(bands(r))[1]).toFixed(1)).join('L')}L${rs.slice().reverse().map((r) => X(r).toFixed(1) + ',' + Y(f(bands(r))[0]).toFixed(1)).join('L')}Z" fill="${col}" stroke="none"/>`;
    let h = area((b) => b.lo, 'color-mix(in srgb,var(--p) 85%,transparent)') + area((b) => b.hi, 'color-mix(in srgb,var(--ch) 30%,transparent)');
    for (let e = -20; e <= 0; e += 5) h += `<text x="${m.l - 6}" y="${Y(e) + 4}" text-anchor="end">${e}</text>`;
    for (let r = 0.2; r <= 0.8; r += W < 420 ? 0.2 : 0.1) h += `<text x="${X(r)}" y="${H - m.b + 18}" text-anchor="middle">${fmt(r, 1)}</text>`;
    h += `<path d="M${m.l},${m.t}V${H - m.b}H${W - m.r}" fill="none" stroke="var(--ink)"/><text x="${W - m.r}" y="${H - 4}" text-anchor="end" style="fill:var(--mut)">${S.axCrystal[0]}</text><text x="${m.l}" y="${m.t - 8}" style="fill:var(--mut)">${S.axCrystal[1]}</text>`;
    h += `<path d="M${X(R0)},${m.t}V${H - m.b}" stroke="var(--mut)" stroke-dasharray="3 4"/><text x="${X(R0) + 4}" y="${m.t + 12}" style="fill:var(--mut)">${S.lab.real}</text>`;
    h += `<text x="${X(0.78)}" y="${Y(ES) - 8}" text-anchor="end" class="lbl" style="fill:var(--mut)">${S.lab.s}</text><text x="${X(0.78)}" y="${Y(EP) - 8}" text-anchor="end" class="lbl" style="fill:var(--mut)">${S.lab.p}</text>`;
    h += `<text x="${X(0.2)}" y="${Y(bands(0.2).lo[1]) + 16}" class="lbl" style="font-weight:600">${S.lab.vb}</text><text x="${X(0.2)}" y="${Y(bands(0.2).hi[0]) - 8}" class="lbl" style="font-weight:600">${S.lab.cb}</text>`;
    h += `<path d="M${X(P.r)},${m.t}V${H - m.b}" stroke="var(--acc)" stroke-width="2"/>`;
    fig1.innerHTML = h;
  }
  function ladderChart() {
    const W = fig2.clientWidth, H = fig2.clientHeight;
    if (!W) return;
    const N = Math.round(P.N), b = bands(P.r), m = { l: 60, r: 140, t: 18, b: 18 }, y0 = -22, y1 = 4;
    const Y = (e: number) => m.t + ((y1 - e) / (y1 - y0)) * (H - m.t - m.b), xl = m.l, xr = Math.max(m.l + 60, W - m.r);
    let h = '';
    const lines = (band: [number, number], full: boolean, label: string) => {
      const n = Math.min(N, 60);
      for (let i = 0; i < n; i++) {
        const e = n === 1 ? (band[0] + band[1]) / 2 : band[0] + ((band[1] - band[0]) * i) / (n - 1);
        h += `<path d="M${xl},${Y(e).toFixed(1)}H${xr}" stroke="${full ? 'var(--acc2)' : 'var(--ch)'}" stroke-width="${n > 30 ? 1 : 1.6}" opacity="${full ? 0.9 : 0.55}"/>`;
      }
      h += `<text x="${xr + 8}" y="${Y((band[0] + band[1]) / 2) + 4}" class="lbl">${label}</text>`;
      h += `<text x="${xr + 8}" y="${Y((band[0] + band[1]) / 2) + 20}" class="lbl" style="fill:var(--mut)">${4 * N} ${S.lab.states}</text>`;
    };
    lines(b.lo, true, b.mixed ? S.lab.vb : S.lab.s);
    lines(b.hi, false, b.mixed ? S.lab.cb : S.lab.p);
    const g = gapOf(P.r);
    if (g > 0.05) h += `<text x="${xr + 8}" y="${(Y(b.lo[1]) + Y(b.hi[0])) / 2 + 4}" class="lbl" style="fill:var(--fld);font-weight:600">${fmt(g, 2)} eV</text>`;
    for (let e = -20; e <= 0; e += 5) h += `<text x="${m.l - 6}" y="${Y(e) + 4}" text-anchor="end">${e}</text>`;
    fig2.innerHTML = h;
  }

  /* ---------- testi ---------- */
  function texts() {
    let kv: [string, string][] = [], big = '', t: string[] = [], titles: string[] = [], caps: string[] = [];
    if (tab === 'atom') {
      const el = ELS[P.el], v = el.sh[el.sh.length - 1], name = S.names[el.s];
      big = String(v);
      kv = [[S.kvAtom[0], String(el.Z)], [S.kvAtom[1], `${el.Z} | ${el.N}`], [S.kvAtom[2], el.sh.join(', ')], [S.kvAtom[3], String(v)]];
      t = S.explainAtom({ name, sym: el.s, Z: el.Z, shells: el.sh.join(' + '), v, role: S.role(v) });
      titles = S.chartsAtom; caps = S.capsAtom;
    } else if (tab === 'bond') {
      const pr = PAIRS[P.pair], d = P.d * pr.r0, E = morse(d, pr.r0, pr.De);
      big = fmt(E, 2) + ' eV';
      kv = [[S.kvBond[0], fmt(d, 3) + ' nm'], [S.kvBond[1], fmt(pr.r0, 3) + ' nm'], [S.kvBond[2], fmt(pr.De, 2) + ' eV'], [S.kvBond[3], fmt(E, 2) + ' eV']];
      t = S.explainBond({ pair: pr.s, d: fmt(d, 3) + ' nm', r0: fmt(pr.r0, 3) + ' nm', De: fmt(pr.De, 2) + ' eV', E: fmt(E, 2) + ' eV', zone: P.d > 2.2 ? 'far' : P.d < 0.85 ? 'near' : 'bond' });
      titles = S.chartsBond; caps = S.capsBond;
    } else {
      const N = Math.round(P.N), shown = new Set(order.slice(0, N)), nb = G.bonds.filter((b) => shown.has(b.a) && shown.has(b.b)).length, g = gapOf(P.r);
      big = fmt(g, 2) + ' eV';
      const mixed = bands(P.r).mixed;
      kv = [[S.kvCrystal[0], String(N)], [S.kvCrystal[1], String(P.r < 0.5 ? nb : 0)], [S.kvCrystal[2], String(4 * N)], [mixed ? S.kvCrystal[3] : S.sepSP, fmt(g, 2) + ' eV']];
      const zone = P.r > 0.5 ? 'far' : P.r > 0.27 ? 'mix' : P.r >= 0.215 ? 'real' : 'comp';
      t = S.explainCrystal({ N, bonds: P.r < 0.5 ? nb : 0, e: 4 * N, a: fmt(P.r, 3) + ' nm', gap: fmt(g, 2) + ' eV', zone });
      titles = S.chartsCrystal; caps = S.capsCrystal;
    }
    $('bigL').textContent = tab === 'crystal' && !bands(P.r).mixed ? S.sepSP : S.big[tab];
    $('big').textContent = big;
    $('kv').innerHTML = kv.map((a) => `<div><span>${a[0]}</span><b>${a[1]}</b></div>`).join('');
    $('eh').textContent = t[0];
    $('et').innerHTML = t.slice(1).map((p) => `<p>${p}</p>`).join('');
    $('h1').textContent = titles[0]; $('h2').textContent = titles[1];
    $('c1').textContent = caps[0]; $('c2').textContent = caps[1];
    for (const s of PSL[tab]) syncSlider(root, `${uid}-${s.k}`, s.min, s.max, s.st, P[s.k], s.f(P[s.k]));
  }
  function charts() {
    if (tab === 'atom') { const el = ELS[P.el]; lewis(fig1, [el.s], [el.sh[el.sh.length - 1]], false, 1); shellsChart(); }
    else if (tab === 'bond') {
      const pr = PAIRS[P.pair], v = pr.s === 'H' ? 1 : 4;
      morseChart();
      lewis(fig2, [pr.s, pr.s], [v, v], P.d < 2.2, P.d < 2.2 ? 1 : 1.5);
    } else { bandChart(); ladderChart(); }
  }
  function refresh(rebuildBond = false) {
    if (tab === 'bond' && (rebuildBond || !cores.length)) buildBond();
    if (tab === 'crystal') updCrystal();
    texts(); charts();
    saveState(KEY, [P]);
  }

  /* ---------- avvio ---------- */
  buildAtom();
  initCrystal();
  if (st) { st.resize(stage.clientWidth, stage.clientHeight, 10); }
  setTab(tab);
  const ro = new ResizeObserver(() => { if (st) st.resize(stage.clientWidth, stage.clientHeight, 10); charts(); });
  ro.observe(stage); ro.observe(fig1); ro.observe(fig2);
  const vis = whenVisible(root);
  let last = performance.now();
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (vis.visible && st) {
      if (!paused) {
        if (tab === 'atom') animAtom(dt);
        else if (tab === 'bond') animBond(dt);
        else gCry.rotation.y += dt * 0.15 * P.speed;
      }
      st.renderer.render(st.scene, st.cam);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
