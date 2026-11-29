import type { Lang } from '../../i18n';
import { stepsStrings } from './strings';

/**
 * Disegno a fasi: il percorso del dato fino al nodo X e il percorso del clock fino alla porta.
 * data-kind="setup": D passa da 0 a 1 prima del fronte. data-kind="hold": D passa da 1 a 0 dopo il fronte.
 */
const C0 = [74, 111, 227], C1 = [240, 138, 36];
const col = (v: number) => { v = Math.max(0, Math.min(1, v)); return 'rgb(' + C0.map((a, i) => Math.round(a + (C1[i] - a) * v)).join(',') + ')'; };

const KINDS = {
  setup: { a: 0, b: 1, tau: 60, tin: 40, tr: 35, tck: 40, cases: [-200, -35], lo: -250, hi: 250 },
  hold: { a: 1, b: 0, tau: 40, tin: 20, tr: 30, tck: 70, cases: [95, 10], lo: -80, hi: 300 },
};

export function initSteps(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const kind = (root.dataset.kind as 'setup' | 'hold') || 'setup';
  const S = stepsStrings(lang), L = S.lbl, K = KINDS[kind];
  const $ = <E extends Element = HTMLElement>(r: string) => root.querySelector(`[data-r="${r}"]`) as E;
  let cs = 0, step = 0, t = 0, target = 0;

  const X = (tt: number) => {
    const arr = K.cases[cs] + K.tin;
    const rc = (u: number) => (u < arr ? K.a : K.b + (K.a - K.b) * Math.exp(-(u - arr) / K.tau));
    if (tt <= K.tck) return rc(tt);
    const v0 = rc(K.tck);
    return Math.max(0, Math.min(1, 0.5 + (v0 - 0.5) * Math.exp((tt - K.tck) / K.tr)));
  };
  const steps = () => {
    const td = K.cases[cs], v0 = X(K.tck);
    return S.steps(kind, { td, arr: td + K.tin, tck: K.tck, v0, ok: (v0 > 0.5) === (kind === 'setup' ? K.b === 1 : K.a === 1) }).sort((p, q) => p.t - q.t);
  };

  const tX = (v: number) => 110 + ((v - K.lo) / (K.hi - K.lo)) * 530;
  const tx = (x: number, y: number, s: string, st = '', a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" style="${st}">${s}</text>`;
  const mut = 'fill:var(--mut);font-size:12px';
  const inv = (x0: number, x1: number, y: number, hh: number, r = 5) => {
    const d = x1 > x0 ? 1 : -1;
    return `<path d="M${x0} ${y - hh}L${x1} ${y}L${x0} ${y + hh}Z" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.2"/><circle cx="${x1 + d * r}" cy="${y}" r="${r}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.2"/>`;
  };
  $<SVGSVGElement>('sv').innerHTML = `
  <defs><marker id="${root.id}-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M2 1L8 5L2 9" fill="none" stroke="context-stroke" stroke-width="1.5"/></marker>
  <clipPath id="${root.id}-tk"><rect x="300" y="70" width="70" height="120" rx="6"/></clipPath></defs>
  ${tx(40, 40, L.dpin, mut, 'start')}
  <circle data-e="pin" cx="52" cy="130" r="10" stroke="var(--ink)"/>
  <path data-e="w1" d="M62 130H110" stroke-width="5" fill="none"/>${inv(110, 150, 130, 22)}
  ${tx(130, 96, L.inv, mut)}
  <path data-e="w2" d="M160 130H205" stroke-width="5" fill="none"/>
  <circle cx="208" cy="130" r="5" fill="var(--ink)"/><circle cx="262" cy="130" r="5" fill="var(--ink)"/>
  <line data-e="lever" x1="208" y1="130" x2="262" y2="130" stroke-width="5" stroke-linecap="round"/>
  ${tx(235, 96, L.gate, mut)}<text data-e="gt" x="235" y="80" text-anchor="middle" style="font-size:12px;font-weight:600"></text>
  ${tx(40, 214, L.cpin, mut, 'start')}
  <circle data-e="cpin" cx="52" cy="240" r="10" stroke="var(--ink)"/>
  <path data-e="c1" d="M62 240H100" stroke-width="5" fill="none"/>${inv(100, 126, 240, 14, 4)}
  <path data-e="c2" d="M134 240H150" stroke-width="5" fill="none"/>${inv(150, 176, 240, 14, 4)}
  <path data-e="c3" d="M184 240H235V150" stroke-width="5" fill="none"/>
  ${tx(140, 272, L.cinv, mut)}
  <path data-e="w3" d="M267 130H300" stroke-width="5" fill="none"/>
  <rect x="300" y="70" width="70" height="120" rx="6" fill="var(--pan)"/>
  <rect data-e="water" x="300" y="190" width="70" height="0" clip-path="url(#${root.id}-tk)"/>
  <rect x="300" y="70" width="70" height="120" rx="6" fill="none" stroke="var(--ink)" stroke-width="1.5"/>
  <path d="M296 130H374" stroke="var(--ink)" stroke-dasharray="5 4" fill="none"/>${tx(378, 134, L.mid, mut, 'start')}
  ${tx(335, 60, L.x, 'font-weight:600')}<text data-e="xt" x="335" y="210" text-anchor="middle" style="font-size:12px"></text>
  <path data-e="w4" d="M370 100H440" stroke-width="5" fill="none"/>${inv(440, 476, 100, 18)}
  <path data-e="w5" d="M486 100H530V170H486" stroke-width="5" fill="none"/>${inv(480, 444, 170, 18)}
  <path data-e="w6" d="M434 170H400V160H370" stroke-width="5" fill="none"/>
  <path data-e="w7" d="M530 100H600" stroke-width="5" fill="none" marker-end="url(#${root.id}-ar)"/>
  ${tx(560, 86, L.slave, mut)}${tx(485, 216, L.loop, mut)}<text data-e="lt" x="485" y="232" text-anchor="middle" style="font-size:12px;font-weight:600"></text>
  ${L.rows.map((r, i) => tx(16, 317 + 40 * i, r, mut, 'start')).join('')}
  <path d="M110 325H640M110 365H640M110 405H640M110 445H640" stroke="var(--line)" fill="none"/>
  <rect data-e="win" y="296" height="156" fill="var(--warn)" opacity=".15"/>
  <text data-e="wt" y="290" text-anchor="middle" style="fill:var(--warn);font-size:12px">${L.win}</text>
  <path data-e="g0" fill="none" stroke="var(--ink)" stroke-width="2"/><path data-e="g1" fill="none" stroke="var(--ink)" stroke-width="2"/>
  <path data-e="g2" fill="none" stroke="var(--ink)" stroke-width="2"/><path data-e="g3" fill="none" stroke="var(--acc2)" stroke-width="2.5"/>
  <path d="M110 432H640" stroke="var(--mut)" stroke-dasharray="3 4" fill="none"/>
  <line data-e="cur" y1="292" y2="452" stroke="var(--fld)" stroke-width="2"/>
  <text data-e="et" y="472" text-anchor="middle" style="${mut}">${L.edge}</text>`;
  const E = (k: string) => root.querySelector(`[data-e="${k}"]`) as SVGElement;
  const set = (k: string, a: string, v: string | number) => E(k).setAttribute(a, String(v));

  function draw() {
    const td = K.cases[cs], d = t >= td ? K.b : K.a, di = t >= td + K.tin ? K.b : K.a, x = X(t), on = t < K.tck;
    const ck = t >= 0 ? 1 : 0, cki = t >= K.tck ? 1 : 0;
    set('pin', 'fill', col(d)); set('cpin', 'fill', col(ck));
    const w = (k: string, v: number) => set(k, 'stroke', col(v));
    w('w1', d); w('w2', di); w('w3', on && di !== K.a ? (x + di) / 2 : x);
    w('w4', x); w('w5', 1 - x); w('w6', t > K.tck ? x : 1 - x); w('w7', x);
    w('c1', ck); w('c2', t >= K.tck / 2 ? 1 - ck : 1); w('c3', cki);
    set('lever', 'x2', on ? 262 : 254); set('lever', 'y2', on ? 130 : 104); set('lever', 'stroke', on ? 'var(--ok)' : 'var(--acl)');
    const gt = E('gt'); gt.textContent = on ? L.on : L.off; gt.style.fill = on ? 'var(--ok)' : 'var(--acl)';
    const lt = E('lt'); lt.textContent = t > K.tck ? L.loopOn : L.loopOff; lt.style.fill = t > K.tck ? 'var(--ok)' : 'var(--mut)';
    const h = 120 * x; set('water', 'y', 190 - h); set('water', 'height', h); set('water', 'fill', col(x));
    E('xt').textContent = Math.round(x * 100) + '% ' + L.vdd;
    const row = (y: number, f: (u: number) => number) => {
      let s = '';
      for (let i = 0; i <= 200; i++) { const u = K.lo + ((K.hi - K.lo) * i) / 200; s += (i ? 'L' : 'M') + tX(u).toFixed(1) + ',' + (y - f(u) * 24).toFixed(1); }
      return s;
    };
    set('g0', 'd', row(325, (u) => (u >= 0 ? 1 : 0))); set('g1', 'd', row(365, (u) => (u >= K.tck ? 1 : 0)));
    set('g2', 'd', row(405, (u) => (u >= td ? K.b : K.a))); set('g3', 'd', row(445, X));
    set('win', 'x', tX(0)); set('win', 'width', tX(K.tck) - tX(0)); set('wt', 'x', tX(K.tck / 2) + (kind === 'setup' ? 70 : 0));
    set('cur', 'x1', tX(t)); set('cur', 'x2', tX(t)); set('et', 'x', tX(0));
  }
  function render() {
    const st = steps();
    $('cap').textContent = st[step].c;
    $('sn').textContent = `${step + 1} / ${st.length} · ${st[step].n}`;
    $('dots').innerHTML = st.map((_, i) => `<i style="width:10px;height:10px;border-radius:50%;display:inline-block;background:${i === step ? 'var(--ink)' : 'var(--line)'}"></i>`).join('');
    target = st[step].t;
    root.querySelectorAll<HTMLButtonElement>('[data-case]').forEach((b) => b.classList.toggle('pri', +b.dataset.case! === cs));
  }
  const reset = () => { step = 0; t = steps()[0].t; render(); };
  $('pv').addEventListener('click', () => { const n = steps().length; step = (step - 1 + n) % n; if (!step) t = steps()[0].t; render(); });
  $('nx').addEventListener('click', () => { const n = steps().length; step = (step + 1) % n; if (!step) t = steps()[0].t; render(); });
  root.querySelectorAll<HTMLButtonElement>('[data-case]').forEach((b) => b.addEventListener('click', () => { cs = +b.dataset.case!; reset(); }));
  reset();
  const speed = (K.hi - K.lo) / 260;
  const frame = () => {
    const dt = target - t;
    t = Math.abs(dt) > speed ? t + Math.sign(dt) * speed : target;
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
