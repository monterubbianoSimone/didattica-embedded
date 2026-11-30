import type { Lang } from '../../i18n';
import { makeStage, type Stage3D } from '../core/three-kit';

/** Testi comuni a ogni simulatore dei fondamenti (usati anche dal componente Astro). */
export interface FrameStrings {
  tabs: string[];
  caps: string[];
  legend: [string, string][];
  bigLabel: string;
  c1: [string, string];
  c2: [string, string];
  paramsTitle: string;
}
export const common = (lang: Lang) => ({
  center: lang === 'it' ? 'Centra' : 'Center',
  reset: lang === 'it' ? 'Ripristina valori predefiniti' : 'Restore defaults',
  eqTitle: lang === 'it' ? 'Equazioni usate' : 'Equations used',
  noGL: lang === 'it' ? 'Il tuo browser non mostra il 3D (WebGL non disponibile): usa la vista schema.' : 'Your browser cannot show 3D (WebGL unavailable): use the schematic view.',
});

/**
 * Struttura comune: schede (3D o SVG), stage, ridimensionamento, centratura.
 * views[i] = '3d' usa il canvas, 'svg' usa l'SVG dello stage.
 */
export function makeFrame(root: HTMLElement, S: FrameStrings, views: ('3d' | 'svg')[], spans: number[], onChange: (i: number) => void) {
  const $ = <E extends Element = HTMLElement>(r: string) => root.querySelector(`[data-r="${r}"]`) as E;
  const stage = $('stage'), cv = $<HTMLCanvasElement>('cv'), sv = $<SVGSVGElement>('sv');
  const lang = (root.dataset.lang as Lang) || 'it';
  const st: Stage3D | null = views.includes('3d') ? makeStage(cv) : null;
  let view = 0;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-tab]')];
  const resetCam = () => {
    if (!st || views[view] !== '3d') return;
    st.resize(stage.clientWidth, stage.clientHeight, spans[view]);
    st.reset();
  };
  function setView(i: number) {
    if (views[i] === '3d' && !st) i = views.indexOf('svg');
    view = i;
    tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
    const is3 = views[i] === '3d';
    cv.style.display = is3 ? 'block' : 'none';
    sv.style.display = is3 ? 'none' : 'block';
    $('rv').style.display = is3 ? '' : 'none';
    $('cap').textContent = (!st && views.includes('3d') ? common(lang).noGL + ' ' : '') + S.caps[i];
    resetCam();
    onChange(i);
  }
  tabs.forEach((t, k) => t.addEventListener('click', () => setView(k)));
  $('rv').addEventListener('click', resetCam);
  const ro = new ResizeObserver(() => { if (st && views[view] === '3d') st.resize(stage.clientWidth, stage.clientHeight, spans[view]); onChange(view); });
  ro.observe(stage);
  return { $, st, stage, cv, sv, lang, setView, get view() { return view; }, render: () => { if (st && views[view] === '3d') st.renderer.render(st.scene, st.cam); } };
}
