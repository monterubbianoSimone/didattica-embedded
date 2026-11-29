/**
 * Modello di un flip-flop D master–slave a porte di trasmissione (tempi in ps, tensioni in unità di V_DD).
 *
 * - Finché il clock interno è basso la porta d'ingresso del master conduce: il nodo X segue il dato
 *   interno con una costante di tempo RC τ_in (il dato arriva dopo il ritardo interno t_D,int).
 * - Quando il clock interno sale (dopo t_CK,int dal fronte esterno) la porta si chiude e si accende
 *   la retroazione: il latch amplifica lo scarto δ dal punto di metà, δ(t) = δ0·e^{t/τ}.
 * - Lo slave si apre insieme e porta X in uscita dopo t_slave.
 * Setup e hold sono definiti con la convenzione usuale: t_CQ cresce al massimo del 10% rispetto al valore nominale.
 */
export interface FFParams { tauIn: number; tDin: number; tCk: number; tauR: number; tSl: number }

export const T_MAX = 5000; // oltre questo t_res lo mostriamo come "non si risolve"
export const DEGRADE = 0.1;

export function ffTimes(p: FFParams) {
  const tcq0 = p.tCk + p.tSl;
  const thr = 0.5 * Math.exp((-DEGRADE * tcq0) / p.tauR);
  const tsu = p.tDin - p.tCk - p.tauIn * Math.log(0.5 - thr);
  const th = p.tCk - p.tDin + p.tauIn * Math.log(0.5 + thr);
  const center = p.tCk - p.tDin - p.tauIn * Math.LN2;
  return { tcq0, thr, tsu, th, center, T0: 2 * p.tauIn };
}

/** Cosa succede se D passa da a a b all'istante td (ps, 0 = fronte del clock). */
export function capture(p: FFParams, td: number, a: number, b: number) {
  const D = p.tCk - (td + p.tDin);
  const f = D > 0 ? Math.exp(-D / p.tauIn) : 1;
  const v0 = b + (a - b) * f;
  const d0 = v0 - 0.5;
  const cap = d0 >= 0 ? 1 : 0;
  const tres = Math.min(T_MAX, p.tauR * Math.log(0.5 / Math.max(Math.abs(d0), 1e-300)));
  return { v0, d0, cap, tres, tcq: p.tCk + tres + p.tSl };
}
export type Capture = ReturnType<typeof capture>;

const cl = (v: number) => Math.max(0, Math.min(1, v));

/** Tensioni dei nodi all'istante t. */
export function nodes(p: FFParams, td: number, a: number, b: number, c: Capture, t: number) {
  const X = (u: number) => {
    if (u <= p.tCk) {
      const t0 = td + p.tDin;
      return u < t0 ? a : b + (a - b) * Math.exp(-(u - t0) / p.tauIn);
    }
    return cl(0.5 + c.d0 * Math.exp(Math.min(60, (u - p.tCk) / p.tauR)));
  };
  const x = X(t);
  const q = t < p.tCk + p.tSl ? a : X(t - p.tSl);
  const ramp = (t0: number) => cl((t - t0) / 12 + 0.5);
  return {
    clk: ramp(0), clki: ramp(p.tCk), clkb: 1 - ramp(p.tCk), d: t >= td ? b : a, di: t >= td + p.tDin ? b : a,
    x, xb: 1 - x, q, y: 1 - q,
  };
}

/** Tempo medio tra due guasti di un sincronizzatore [s]. */
export function mtbf(tauR: number, T0: number, fc: number, fd: number, tr: number) {
  return Math.exp(tr / tauR) / (T0 * 1e-12 * fc * fd);
}
