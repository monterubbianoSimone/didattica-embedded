/** Controlli comuni: slider con etichetta, memoria locale, cambio vista. */

export interface SliderDef {
  k: string;
  n: string; // nome con eventuali <sub>
  d: string; // descrizione
  min: number;
  max: number;
  st: number;
  f: (v: number) => string;
}

export const sliderHTML = (id: string, n: string, d: string) =>
  `<div class="sl"><label for="${id}"><span>${n} <em>${d}</em></span><output id="o-${id}"></output></label><input type="range" id="${id}"></div>`;

/** Allinea gli slider ai valori correnti (con limiti e formattazione). */
export function syncSlider(root: HTMLElement, id: string, min: number, max: number, step: number, value: number, text: string) {
  const el = root.querySelector<HTMLInputElement>('#' + id);
  if (!el) return;
  el.min = String(min); el.max = String(max); el.step = String(step); el.value = String(value);
  const o = root.querySelector('#o-' + id);
  if (o) o.textContent = text;
}

export function loadState<T extends object>(key: string, target: T[]) {
  try {
    const sv = JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(sv)) sv.forEach((v, i) => target[i] && Object.assign(target[i], v));
  } catch { /* memoria non disponibile */ }
}
export function saveState(key: string, src: object[]) {
  try { localStorage.setItem(key, JSON.stringify(src)); } catch { /* ignora */ }
}

/** Scorciatoia per cercare elementi dentro il simulatore. */
export const finder = (root: HTMLElement) => <E extends Element = HTMLElement>(s: string) => root.querySelector(s) as E;

/** Esegue fn solo quando il simulatore è visibile sullo schermo (risparmia batteria). */
export function whenVisible(root: HTMLElement) {
  const state = { visible: true };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => { state.visible = en[0].isIntersecting; });
    io.observe(root);
  }
  return state;
}
