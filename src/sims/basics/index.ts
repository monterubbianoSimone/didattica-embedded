import type { Lang } from '../../i18n';
import { capacitorStrings } from './capacitor.strings';
import { currentStrings } from './current.strings';
import type { FrameStrings } from './frame';
import { resistanceStrings } from './resistance.strings';
import { voltageStrings } from './voltage.strings';

export type BasicsKind = 'voltage' | 'current' | 'resistance' | 'capacitor';

/** Testi della cornice comune per il componente Astro. */
export function frameStringsOf(kind: BasicsKind, lang: Lang): FrameStrings {
  return { voltage: voltageStrings, current: currentStrings, resistance: resistanceStrings, capacitor: capacitorStrings }[kind](lang).frame;
}
