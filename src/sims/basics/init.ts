import { initCapacitor } from './capacitor';
import { initCurrent } from './current';
import { initResistance } from './resistance';
import { initVoltage } from './voltage';

/** Avvia il simulatore giusto in base a data-kind. */
export function initBasics(el: HTMLElement) {
  const f = { voltage: initVoltage, current: initCurrent, resistance: initResistance, capacitor: initCapacitor }[el.dataset.kind as 'voltage'];
  if (f) f(el);
}
