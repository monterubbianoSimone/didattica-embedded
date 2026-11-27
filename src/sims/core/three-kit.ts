import * as THREE from 'three';
import type { Pt } from './svg';

/** Strumenti comuni per le scene 3D dei simulatori. */

function canvasTex(draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Pallino pieno (elettroni). */
export const circleTex = () => canvasTex((x) => { x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fillStyle = '#fff'; x.fill(); });
/** Pallino bianco con bordo rosso (lacune). */
export const holeTex = () => canvasTex((x) => {
  x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 7; x.strokeStyle = '#b03a48'; x.stroke();
});

/** Etichetta 3D (sprite) con testo aggiornabile. */
export function makeLabel() {
  const c = document.createElement('canvas');
  c.width = 360; c.height = 120;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(2.1, 0.7, 1);
  s.renderOrder = 10;
  s.userData = { c, t };
  return s;
}
export function setLabel(s: THREE.Sprite, a: string, b = '') {
  const { c, t } = s.userData as { c: HTMLCanvasElement; t: THREE.CanvasTexture };
  const x = c.getContext('2d')!;
  x.clearRect(0, 0, 360, 120);
  x.fillStyle = 'rgba(18,20,24,.86)';
  x.beginPath();
  if (x.roundRect) x.roundRect(4, 8, 352, 104, 26); else x.rect(4, 8, 352, 104);
  x.fill();
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 46px Inter, sans-serif';
  x.fillText(a, 180, b ? 46 : 60);
  if (b) { x.font = '500 28px Inter, sans-serif'; x.fillStyle = '#ffd34d'; x.fillText(b, 180, 90); }
  t.needsUpdate = true;
}

/** Nuvola di punti con n posizioni aggiornabili. */
export function makePoints(n: number, m: THREE.PointsMaterial) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 5;
  return p;
}
export const pointsMat = (size: number, map: THREE.Texture, color?: number) =>
  new THREE.PointsMaterial({ size, map, color: color ?? 0xffffff, alphaTest: 0.5, transparent: true });

export function boxMesh(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
  o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return o;
}
export function shapeMesh(poly: Pt[], m: THREE.Material, z: number) {
  const s = new THREE.Shape(poly.map((p) => new THREE.Vector2(p[0], p[1])));
  const o = new THREE.Mesh(new THREE.ShapeGeometry(s), m);
  o.position.z = z;
  return o;
}
export function extrudeMesh(poly: Pt[], depth: number, m: THREE.Material, z0: number) {
  const s = new THREE.Shape(poly.map((p) => new THREE.Vector2(p[0], p[1])));
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), m);
  o.position.z = z0;
  return o;
}
export function fieldArrow(x: number, y: number, dx: number, dy: number, L: number, z: number) {
  const a = new THREE.ArrowHelper(
    new THREE.Vector3(dx, dy, 0), new THREE.Vector3(x - (dx * L) / 2, y - (dy * L) / 2, z), L, 0x0a9a66,
    Math.min(0.12, L * 0.4), Math.min(0.08, L * 0.3),
  );
  a.renderOrder = 6;
  return a;
}
/** Svuota un gruppo liberando le geometrie (non quelle condivise delle frecce). */
export function clearGroup(g: THREE.Group) {
  g.children.slice().forEach((o: any) => { g.remove(o); if (o.geometry && !o.isArrowHelper) o.geometry.dispose(); });
}

export const stdMat = (color: number, o: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });

/** Scena, camera, luci e controllo orbitale minimale (trascina, rotella, pizzico). */
export function makeStage(canvas: HTMLCanvasElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 300);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x606878, 2.4));
  const dl = new THREE.DirectionalLight(0xffffff, 2.0);
  dl.position.set(5, 12, 9);
  scene.add(dl);
  const orb = { th: -0.62, ph: 0.5, rad: 18, base: 18, tx: 0, ty: 0 };
  const place = () => {
    cam.position.set(
      orb.tx + orb.rad * Math.cos(orb.ph) * Math.sin(-orb.th),
      orb.ty + orb.rad * Math.sin(orb.ph),
      orb.rad * Math.cos(orb.ph) * Math.cos(orb.th),
    );
    cam.lookAt(orb.tx, orb.ty, 0);
  };
  const pts = new Map<number, [number, number]>();
  let pd = 0;
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1) {
      orb.th += (e.clientX - p[0]) * 0.008;
      orb.ph = Math.max(-0.4, Math.min(1.45, orb.ph + (e.clientY - p[1]) * 0.008));
    }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pd) orb.rad = Math.max(6, Math.min(45, (orb.rad * pd) / d));
      pd = d;
    }
    place();
  });
  const up = (e: PointerEvent) => { pts.delete(e.pointerId); pd = 0; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    orb.rad = Math.max(6, Math.min(45, orb.rad * (1 + Math.sign(e.deltaY) * 0.08)));
    place();
  }, { passive: false });
  const resize = (w: number, h: number, span: number) => {
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    orb.base = Math.max(14, (span * 1.35) / Math.min(1.4, cam.aspect) + 3);
  };
  const reset = () => { orb.th = -0.62; orb.ph = 0.5; orb.rad = orb.base; place(); };
  return { renderer, scene, cam, orb, place, resize, reset };
}
export type Stage3D = NonNullable<ReturnType<typeof makeStage>>;
