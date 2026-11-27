/** Costanti fisiche in unità CGS-pratiche usate nei semiconduttori (cm, V, C). */
export const Q = 1.602e-19; // carica elementare [C]
export const EPS_SI = 1.04e-12; // permittività del silicio [F/cm]
export const EPS_OX = 3.45e-13; // permittività dell'ossido SiO2 [F/cm]
export const K_B = 8.617e-5; // costante di Boltzmann [eV/K]

/** Tensione termica kT/q [V]. */
export const thermalVoltage = (T: number) => K_B * T;

/** Concentrazione intrinseca del silicio [cm⁻³], scalata con la temperatura. */
export const intrinsic = (T: number) =>
  1e10 * (T / 300) ** 1.5 * Math.exp((1.12 / (2 * K_B)) * (1 / 300 - 1 / T));

/** Capacità dell'ossido per unità di area [F/cm²] da spessore in nm. */
export const coxFromTox = (toxNm: number) => EPS_OX / (toxNm * 1e-7);

/** Profondità di svuotamento [nm] per una caduta di potenziale psi [V] in un substrato drogato N [cm⁻³]. */
export const depletionNm = (psi: number, N: number) => Math.sqrt((2 * EPS_SI * Math.max(0, psi)) / (Q * N)) * 1e7;
