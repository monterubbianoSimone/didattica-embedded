import type { Lang } from '../../i18n';

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sup = (n: number | string) =>
  String(n).replace(/./g, (c) => (c === '-' ? '⁻' : SUP['0123456789'.indexOf(c)] ?? c));

/** Formattatori numerici per lingua: virgola decimale in italiano, punto in inglese. */
export function makeFormat(lang: Lang) {
  const dec = lang === 'it' ? ',' : '.';
  const fmt = (v: number, d = 2) => {
    if (!isFinite(v)) return '—';
    if (Math.abs(v) < 0.5 * 10 ** -d) v = 0;
    return v.toFixed(d).replace('.', dec).replace('-', '−');
  };
  const fmtI = (I: number) => {
    const a = Math.abs(I), s = I < 0 ? '−' : '';
    if (a > 0 && a < 1e-12) return s + fmt(a * 1e15, 1) + ' fA';
    if (a < 1e-9) return s + fmt(a * 1e12, 1) + ' pA';
    if (a < 1e-6) return s + fmt(a * 1e9, 1) + ' nA';
    if (a < 1e-3) return s + fmt(a * 1e6, 1) + ' µA';
    return s + fmt(a * 1e3, 2) + ' mA';
  };
  const fmtE = (E: number) => {
    const a = Math.abs(E);
    return a >= 1e6 ? fmt(a / 1e6, 2) + ' MV/cm' : fmt(a / 1e3, a >= 1e4 ? 0 : 1) + ' kV/cm';
  };
  const fmtExp = (logv: number, unit: string) => {
    const e = Math.floor(logv + 1e-9), m = 10 ** (logv - e);
    return fmt(m, 1) + '·10' + sup(e) + ' ' + unit;
  };
  return { fmt, fmtI, fmtE, fmtExp, sup };
}
export type Format = ReturnType<typeof makeFormat>;
