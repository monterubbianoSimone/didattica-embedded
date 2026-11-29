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

/* ---------- Silicio: banda proibita, densità di stati, mobilità ---------- */
/** Banda proibita del silicio in funzione della temperatura (Varshni) [eV]. */
export const siEg = (T: number) => 1.17 - (4.73e-4 * T * T) / (T + 636);
/** Concentrazione intrinseca del silicio con E_g(T) e N_c, N_v ∝ T^1.5 [cm⁻³]. */
export const siNi = (T: number) => {
  const t = (T / 300) ** 1.5;
  return Math.sqrt(2.8e19 * t * 1.04e19 * t) * Math.exp(-siEg(T) / (2 * K_B * T));
};
/** Mobilità nel silicio (modello di Caughey–Thomas con dipendenza dalla temperatura) [cm²/V·s]. */
export const siMobility = (carrier: 'n' | 'p', N: number, T: number) => {
  const m = carrier === 'n' ? { max: 1417, min: 68.5, Nref: 9.2e16, a: 0.711, tex: -2.5 } : { max: 470.5, min: 44.9, Nref: 2.23e17, a: 0.719, tex: -2.7 };
  const max = Math.max(m.max * (T / 300) ** m.tex, m.min * 1.05);
  return m.min + (max - m.min) / (1 + (N / m.Nref) ** m.a);
};
