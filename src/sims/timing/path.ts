import type { Lang } from '../../i18n';
import { makeFormat } from '../core/format';
import { loadState, saveState, sliderHTML, syncSlider, whenVisible } from '../core/ui';
import { pathStrings } from './strings';

/** Simulatore del percorso tra due flip-flop: controllo di setup e di hold (tempi in ns). */
export function initTimingPath(root: HTMLElement) {
  const lang = (root.dataset.lang as Lang) || 'it';
  const S = pathStrings(lang);
  const { fmt } = makeFormat(lang);
  const $ = <E extends Element = HTMLElement>(r: string) => root.querySelector(`[data-r="${r}"]`) as E;
  const uid = root.id;

  const DEF = { lf: 2.3, tcq: 0.5, tlmax: 3.2, tlmin: 0.3, tsu: 0.4, th: 0.3, skew: 0 };
  const P: Record<string, number> = { ...DEF };
  const KEY = 'de-timing-path';
  loadState(KEY, [P]);

  const model = () => {
    const f = 10 ** P.lf, T = 1000 / f, tlmin = Math.min(P.tlmin, P.tlmax);
    const arr = P.tcq + P.tlmax, req = T + P.skew - P.tsu, fast = P.tcq + tlmin, hreq = P.th + P.skew;
    const su = req - arr, ho = fast - hreq, den = P.tcq + P.tlmax + P.tsu - P.skew;
    return { f, T, tlmin, arr, req, fast, hreq, su, ho, fmax: den > 0 ? 1000 / den : Infinity, st: su < 0 && ho < 0 ? 'both' : su < 0 ? 'su' : ho < 0 ? 'ho' : 'ok' };
  };
  let M = model();

  /* ---------- tempo ---------- */
  let tNow = 0, playing = true, hold = 0;
  const range = () => [-0.25 * M.T, 1.55 * M.T + Math.max(0, P.skew) + 0.3] as [number, number];
  const clk = (t: number, sk = 0) => { const u = (t - sk) / M.T; return u - Math.floor(u) < 0.5 ? 1 : 0; };
  /** Valore sul filo: 0 = vecchio, 1 = nuovo (lanciato a t=0), 2 = successivo (lanciato a t=T). */
  const prog = (t: number, k: number, d: number) => Math.max(0, Math.min(1, (t - k * M.T - P.tcq) / Math.max(d, 1e-3)));
  const COL = ['var(--l0)', 'var(--l1)', 'var(--don)'];

  /* ---------- circuito (SVG animato) ---------- */
  const sv = $<SVGSVGElement>('sv'), tv = $<SVGSVGElement>('tv');
  const LONG = 'M230,205H300V150H680V235H715', SHORT = 'M300,205V330H680V265H715';
  function drawCircuit() {
    const gates = [380, 460, 540, 620].map((x) => `<rect x="${x - 22}" y="130" width="44" height="40" rx="8" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.6"/>`).join('');
    let h = `<rect x="320" y="95" width="400" height="275" rx="28" fill="none" stroke="var(--mut)" stroke-dasharray="6 6"/>
    <text x="520" y="88" text-anchor="middle" style="fill:var(--mut)">${S.lbl.logic}</text>
    <text x="500" y="122" text-anchor="middle" class="lbl" style="font-size:17px">${S.lbl.long}</text><text x="500" y="358" text-anchor="middle" class="lbl" style="font-size:17px">${S.lbl.short}</text>`;
    for (const [d, id] of [[LONG, 'L'], [SHORT, 'S']] as [string, string][]) {
      h += `<path d="${d}" fill="none" stroke="${COL[0]}" stroke-width="7" stroke-linejoin="round"/>`;
      for (const k of [1, 2]) h += `<path data-w="${id}${k}" d="${d}" pathLength="1" fill="none" stroke="${COL[k]}" stroke-width="7" stroke-linejoin="round" stroke-dasharray="0 2"/>`;
    }
    h += `<path data-w="D2" d="M750,250H758V205H770" fill="none" stroke="${COL[0]}" stroke-width="7"/>`;
    h += gates + `<rect x="498" y="310" width="44" height="40" rx="8" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.6"/>`;
    h += `<path d="M700,225h25a25,25 0 0 1 0,50h-25z" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.6"/>`;
    const ff = (x: number, name: string) => `<rect x="${x}" y="160" width="140" height="170" rx="12" fill="var(--pan)" stroke="var(--ink)" stroke-width="2"/><text x="${x + 70}" y="252" text-anchor="middle" style="font:700 22px var(--font-display);fill:var(--ink)">${name}</text><text x="${x + 10}" y="210" style="font-size:19px">D</text><text x="${x + 130}" y="210" text-anchor="end" style="font-size:19px">Q</text><path d="M${x + 50},330l20,-18l20,18" fill="none" stroke="var(--ink)" stroke-width="1.6"/>`;
    h += ff(90, 'FF1') + ff(770, 'FF2');
    h += `<path d="M40,205H90" stroke="${COL[0]}" stroke-width="7"/><text x="40" y="190" style="fill:var(--mut)">D1</text>`;
    // clock
    h += `<rect x="20" y="445" width="80" height="44" rx="10" fill="var(--pan)" stroke="var(--ink)"/><text x="60" y="473" text-anchor="middle" style="font-weight:700">${S.lbl.clk}</text>`;
    h += `<path data-c="1" d="M100,467H160V330" fill="none" stroke="var(--ink)" stroke-width="5"/><path data-c="1" d="M160,467H535" fill="none" stroke="var(--ink)" stroke-width="5"/>`;
    h += `<rect x="535" y="445" width="150" height="44" rx="10" fill="var(--bg)" stroke="var(--warn)" stroke-width="2"/><text x="610" y="474" text-anchor="middle" style="fill:var(--warn);font-weight:600;font-size:17px">${S.lbl.skew} ${fmt(P.skew, 2)} ns</text>`;
    h += `<path data-c="2" d="M685,467H840V330" fill="none" stroke="var(--ink)" stroke-width="5"/>`;
    h += `<circle data-f="1" cx="160" cy="330" r="16" fill="none" stroke="var(--fld)" stroke-width="4" opacity="0"/><circle data-f="2" cx="840" cy="330" r="16" fill="none" stroke="var(--fld)" stroke-width="4" opacity="0"/>`;
    h += `<path data-q2 d="M910,205H975" stroke="${COL[0]}" stroke-width="7"/><text data-r2 x="840" y="140" text-anchor="middle" class="lbl" style="font-weight:700"></text>`;
    h += `<text data-tt x="500" y="535" text-anchor="middle" class="lbl" style="font-weight:600"></text>`;
    sv.innerHTML = h;
  }
  function updCircuit(t: number) {
    const set = (s: string, a: string, v: string) => sv.querySelector(s)?.setAttribute(a, v);
    for (const k of [1, 2]) {
      set(`[data-w="L${k}"]`, 'stroke-dasharray', `${prog(t, k - 1, P.tlmax)} 2`);
      set(`[data-w="S${k}"]`, 'stroke-dasharray', `${prog(t, k - 1, M.tlmin)} 2`);
    }
    // ingresso di FF2: cambia quando arriva il percorso corto, si assesta con quello lungo
    const d2 = (u: number) => { let v = 0; for (const k of [0, 1]) { if (u >= k * M.T + P.tcq + P.tlmax) v = k + 1; else if (u >= k * M.T + P.tcq + M.tlmin) v = -(k + 1); } return v; };
    const v = d2(t), flick = Math.floor(t * 40) % 2;
    const c = v >= 0 ? COL[v] : flick ? COL[-v] : COL[-v - 1];
    set('[data-w="D2"]', 'stroke', c);
    sv.querySelectorAll('[data-c]').forEach((e) => { const sk = (e as SVGElement).dataset.c === '2' ? P.skew : 0; e.setAttribute('stroke', clk(t, sk) ? 'var(--fld)' : 'var(--mut)'); });
    // fronti e catture
    const flash = (sel: string, sk: number) => { const u = ((t - sk) % M.T + M.T) % M.T; set(sel, 'opacity', String(u < 0.12 * M.T ? 1 - u / (0.12 * M.T) : 0)); };
    flash('[data-f="1"]', 0); flash('[data-f="2"]', P.skew);
    let q = 0, msg = '';
    const e1 = P.skew, e2 = M.T + P.skew;
    if (t >= e2) { q = M.su < 0 || M.ho < 0 ? -1 : 1; msg = q > 0 ? '✓ ' + S.lbl.ok : '✗ ' + S.lbl.bad; }
    else if (t >= e1) { q = M.ho < 0 ? -1 : 0; msg = q >= 0 ? '✓ ' + S.lbl.ok : '✗ ' + S.lbl.bad; }
    set('[data-q2]', 'stroke', q < 0 ? 'var(--acl)' : COL[q]);
    const r2 = sv.querySelector('[data-r2]');
    if (r2) { r2.textContent = msg; r2.setAttribute('style', `font-weight:700;fill:${q < 0 ? 'var(--acl)' : 'var(--ok)'}`); }
    const tt = sv.querySelector('[data-tt]');
    if (tt) tt.textContent = 't = ' + fmt(t, 2) + ' ns';
  }

  /* ---------- diagramma temporale ---------- */
  let tvm: { X: (t: number) => number } | null = null;
  function drawTiming() {
    const W = tv.clientWidth, H = tv.clientHeight;
    if (!W) return;
    const [lo, hi] = range(), m = { l: W < 500 ? 70 : 92, r: 16, t: 40, b: 40 }, nr = 4, rh = (H - m.t - m.b) / nr;
    const X = (t: number) => m.l + ((t - lo) / (hi - lo)) * (W - m.l - m.r);
    tvm = { X };
    let h = `<defs><pattern id="${uid}-hx" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="var(--bg)"/><path d="M0,0V8" stroke="var(--warn)" stroke-width="3"/></pattern></defs>`;
    for (const e of [P.skew, M.T + P.skew]) h += `<rect x="${X(e - P.tsu)}" y="${m.t - 4}" width="${X(e + P.th) - X(e - P.tsu)}" height="${H - m.t - m.b + 4}" fill="var(--warn)" opacity=".16"/>`;
    const y0 = (r: number) => m.t + r * rh + rh * 0.8, y1 = (r: number) => m.t + r * rh + rh * 0.25;
    const clkPath = (r: number, sk: number) => {
      let d = '', t = lo;
      const step = M.T / 2;
      let k = Math.floor((lo - sk) / step);
      d = `M${X(lo)},${clk(lo, sk) ? y1(r) : y0(r)}`;
      while (true) {
        k++; t = sk + k * step;
        if (t > hi) break;
        const was = clk(t - 1e-6, sk), now = clk(t + 1e-6, sk);
        d += `H${X(t)}V${now ? y1(r) : y0(r)}`;
        void was;
      }
      return d + `H${X(hi)}`;
    };
    const bus = (r: number, segs: [number, number, string][]) => segs.map(([a, b, f]) => {
      const A = Math.max(lo, a), B = Math.min(hi, b);
      if (B <= A) return '';
      const s = Math.min(5, (X(B) - X(A)) / 2);
      return `<path d="M${X(A)},${(y0(r) + y1(r)) / 2}L${X(A) + s},${y1(r)}H${X(B) - s}L${X(B)},${(y0(r) + y1(r)) / 2}L${X(B) - s},${y0(r)}H${X(A) + s}Z" fill="${f}" stroke="var(--ink)" stroke-width="1.2"/>`;
    }).join('');
    S.rows.forEach((n, r) => { h += `<path d="M${m.l},${m.t + (r + 1) * rh}H${W - m.r}" stroke="var(--line)"/><text x="${m.l - 8}" y="${(y0(r) + y1(r)) / 2 + 4}" text-anchor="end">${n}</text>`; });
    h += `<path d="${clkPath(0, 0)}" fill="none" stroke="var(--ink)" stroke-width="2"/><path d="${clkPath(1, P.skew)}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
    const BIG = 1e3, T = M.T;
    h += bus(2, [[-BIG, P.tcq, COL[0]], [P.tcq, T + P.tcq, COL[1]], [T + P.tcq, BIG, COL[2]]]);
    h += bus(3, [[-BIG, P.tcq + M.tlmin, COL[0]], [P.tcq + M.tlmin, P.tcq + P.tlmax, `url(#${uid}-hx)`], [P.tcq + P.tlmax, T + P.tcq + M.tlmin, COL[1]], [T + P.tcq + M.tlmin, T + P.tcq + P.tlmax, `url(#${uid}-hx)`], [T + P.tcq + P.tlmax, BIG, COL[2]]]);
    for (const e of [0, T]) h += `<path d="M${X(e)},${m.t - 4}V${H - m.b}" stroke="var(--mut)" stroke-dasharray="3 4"/>`;
    for (const e of [P.skew, T + P.skew]) h += `<path d="M${X(e)},${m.t + rh}V${H - m.b}" stroke="var(--ink)" stroke-dasharray="4 3"/>`;
    // margini
    const ya = m.t + 3 * rh + 6, slack = (a: number, b: number, ok: boolean, txt: string, y: number) => {
      const xa = X(a), xb = X(b);
      return `<path d="M${xa},${y}H${xb}" stroke="${ok ? 'var(--ok)' : 'var(--acl)'}" stroke-width="3"/><path d="M${xa},${y - 5}v10M${xb},${y - 5}v10" stroke="${ok ? 'var(--ok)' : 'var(--acl)'}" stroke-width="2"/><text x="${(xa + xb) / 2}" y="${y - 7}" text-anchor="middle" class="lbl" style="fill:${ok ? 'var(--ok)' : 'var(--acl)'};font-weight:600;font-size:12px">${txt}</text>`;
    };
    h += slack(M.arr, M.req, M.su >= 0, (lang === 'it' ? 'setup ' : 'setup ') + fmt(M.su, 2), ya);
    h += slack(M.hreq, M.fast, M.ho >= 0, 'hold ' + fmt(M.ho, 2), ya - 22);
    const xs = M.T / 4 >= 1 ? Math.round(M.T / 4) || 1 : M.T / 4 > 0.4 ? 0.5 : 0.25;
    for (let t = Math.ceil(lo / xs) * xs; t <= hi; t += xs) h += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${fmt(t, xs < 1 ? 2 : 0)}</text>`;
    h += `<text x="${W - m.r}" y="${H - 6}" text-anchor="end" style="fill:var(--mut)">${S.axT}</text>`;
    h += `<text x="${X(P.skew)}" y="${m.t - 10}" text-anchor="middle" class="lbl" style="font-size:12px">${lang === 'it' ? 'fronte 1' : 'edge 1'}</text><text x="${X(T + P.skew)}" y="${m.t - 10}" text-anchor="middle" class="lbl" style="font-size:12px">${lang === 'it' ? 'fronte 2' : 'edge 2'}</text>`;
    h += `<path data-cur d="M0,${m.t - 4}V${H - m.b}" stroke="var(--fld)" stroke-width="2" opacity=".8"/>`;
    tv.innerHTML = h;
  }
  const updCursor = (t: number) => { if (tvm) tv.querySelector('[data-cur]')?.setAttribute('transform', `translate(${tvm.X(t).toFixed(1)},0)`); };

  /* ---------- grafici ---------- */
  function drawSlack() {
    const s = $<SVGSVGElement>('sl'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const fl = 1, fh = 3, m = { l: 52, r: 14, t: 20, b: 36 };
    const sAt = (lf: number) => 1000 / 10 ** lf + P.skew - (P.tcq + P.tlmax + P.tsu);
    const ymax = Math.max(2, M.ho + 0.5, sAt(1.6)), ymin = Math.min(-2, M.ho - 0.5);
    const X = (lf: number) => m.l + ((lf - fl) / (fh - fl)) * (W - m.l - m.r), Y = (v: number) => H - m.b - ((Math.max(ymin - 1, Math.min(ymax + 1, v)) - ymin) / (ymax - ymin)) * (H - m.t - m.b);
    let h = `<clipPath id="${uid}-sc"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath>`;
    const ys = ymax - ymin > 12 ? 5 : ymax - ymin > 6 ? 2 : 1;
    for (let v = Math.ceil(ymin / ys) * ys; v <= ymax; v += ys) h += `<path d="M${m.l},${Y(v)}H${W - m.r}" stroke="${v === 0 ? 'var(--ink)' : 'var(--line)'}"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, 0)}</text>`;
    for (const [e, t] of [[1, '10'], [1.5, '30'], [2, '100'], [2.5, '300'], [3, '1000']] as [number, string][]) h += `<path d="M${X(e)},${m.t}V${H - m.b}" stroke="var(--line)"/><text x="${X(e)}" y="${H - m.b + 18}" text-anchor="middle">${t}</text>`;
    h += `<rect x="${m.l}" y="${Y(0)}" width="${W - m.l - m.r}" height="${Math.max(0, Y(ymin) - Y(0))}" fill="var(--acl)" opacity=".08"/>`;
    const d = Array.from({ length: 201 }, (_, i) => { const lf = fl + ((fh - fl) * i) / 200; return (i ? 'L' : 'M') + X(lf).toFixed(1) + ',' + Y(sAt(lf)).toFixed(1); }).join('');
    h += `<path d="${d}" fill="none" stroke="var(--acc)" stroke-width="3" clip-path="url(#${uid}-sc)"/><path d="M${m.l},${Y(M.ho)}H${W - m.r}" stroke="var(--acc2)" stroke-width="3"/>`;
    if (isFinite(M.fmax) && Math.log10(M.fmax) > fl && Math.log10(M.fmax) < fh) h += `<path d="M${X(Math.log10(M.fmax))},${m.t}V${H - m.b}" stroke="var(--acc)" stroke-dasharray="4 4"/><text x="${X(Math.log10(M.fmax)) + 4}" y="${m.t + 12}" class="lbl" style="fill:var(--acc);font-size:12px">f<tspan dy="3" font-size="9">max</tspan></text>`;
    h += `<circle cx="${X(P.lf)}" cy="${Y(M.su)}" r="6" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/><circle cx="${X(P.lf)}" cy="${Y(M.ho)}" r="6" fill="var(--acc2)" stroke="var(--bg)" stroke-width="2"/>`;
    h += `<text x="${W - m.r - 4}" y="${Y(M.ho) - 7}" text-anchor="end" class="lbl" style="fill:var(--acc2);font-weight:600">${S.slSeries[1]}</text><text x="${X(1.15)}" y="${Y(sAt(1.15)) + (sAt(1.15) > ymax ? 20 : -8)}" class="lbl" style="fill:var(--acc);font-weight:600">${S.slSeries[0]}</text>`;
    h += `<path d="M${m.l},${m.t}V${H - m.b}H${W - m.r}" stroke="var(--ink)" fill="none"/><text x="${m.l}" y="${m.t - 6}" style="fill:var(--mut)">${S.slAx[1]}</text><text x="${W - m.r}" y="${H - 4}" text-anchor="end" style="fill:var(--mut)">f<tspan dy="3" font-size="10">clk</tspan><tspan dy="-3"> (MHz)</tspan></text>`;
    s.innerHTML = h;
  }
  function drawBudget() {
    const s = $<SVGSVGElement>('bu'), W = s.clientWidth, H = s.clientHeight;
    if (!W) return;
    const m = { l: 16, r: 16, t: 20, b: 34 }, tot = Math.max(M.T + P.skew, P.tcq + P.tlmax + P.tsu, 0.1) * 1.08;
    const X = (v: number) => m.l + (Math.max(0, v) / tot) * (W - m.l - m.r), bh = 34;
    let h = '';
    const seg = (y: number, a: number, b: number, f: string, txt: string, ink = '#fff') => {
      if (b - a <= 0) return '';
      return `<rect x="${X(a)}" y="${y}" width="${X(b) - X(a)}" height="${bh}" fill="${f}" stroke="var(--bg)"/>` + (X(b) - X(a) > 34 ? `<text x="${(X(a) + X(b)) / 2}" y="${y + bh / 2 + 5}" text-anchor="middle" style="fill:${ink};font-size:12px;font-weight:600">${txt}</text>` : '');
    };
    const lim = (y: number, v: number, txt: string) => `<path d="M${X(v)},${y - 8}V${y + 2 * bh + 6}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 3"/><text x="${Math.min(X(v), W - m.r - 40)}" y="${y + 2 * bh + 22}" text-anchor="middle" style="font-size:12px">${txt}</text>`;
    const r1 = m.t + 18, r2 = r1 + 2 * bh + 64;
    h += `<text x="${m.l}" y="${r1 - 6}" style="font-weight:600">${S.buRows[0]}</text>`;
    h += seg(r1, 0, P.tcq, 'var(--mut)', 't_CQ') + seg(r1, P.tcq, P.tcq + P.tlmax, 'var(--acc)', lang === 'it' ? 'logica max' : 'max logic') + seg(r1, P.tcq + P.tlmax, P.tcq + P.tlmax + P.tsu, 'var(--warn)', 't_su');
    h += `<rect x="${X(0)}" y="${r1 + bh + 6}" width="${X(M.T + P.skew) - X(0)}" height="${bh * 0.6}" fill="var(--pan)" stroke="var(--ink)"/>`;
    h += lim(r1, M.T + P.skew, 'T + skew');
    h += `<text x="${m.l}" y="${r2 - 6}" style="font-weight:600">${S.buRows[1]}</text>`;
    h += seg(r2, 0, P.tcq, 'var(--mut)', 't_CQ') + seg(r2, P.tcq, P.tcq + M.tlmin, 'var(--acc2)', lang === 'it' ? 'logica min' : 'min logic');
    h += `<rect x="${X(0)}" y="${r2 + bh + 6}" width="${X(P.th + P.skew) - X(0)}" height="${bh * 0.6}" fill="var(--warn)" opacity=".6" stroke="var(--ink)"/>`;
    h += lim(r2, P.th + P.skew, 't_h + skew');
    const ok = (v: number, y: number) => `<text x="${W - m.r}" y="${y - 6}" text-anchor="end" style="font-weight:700;fill:${v >= 0 ? 'var(--ok)' : 'var(--acl)'}">${(lang === 'it' ? 'margine ' : 'slack ') + fmt(v, 2)} ns</text>`;
    h += ok(M.su, r1) + ok(M.ho, r2);
    s.innerHTML = h.replace(/t_CQ/g, 't<tspan dy="3" font-size="9">CQ</tspan>').replace(/t_su/g, 't<tspan dy="3" font-size="9">su</tspan>').replace(/t_h \+ skew/g, 't<tspan dy="3" font-size="9">h</tspan><tspan dy="-3"> + skew</tspan>');
  }

  /* ---------- controlli ---------- */
  const ns = (v: number) => fmt(v, 2) + ' ns';
  const PSL = [
    { k: 'tcq', min: 0.1, max: 2, st: 0.05, f: ns },
    { k: 'tlmax', min: 0, max: 12, st: 0.05, f: ns },
    { k: 'tlmin', min: 0, max: 6, st: 0.05, f: ns },
    { k: 'tsu', min: 0, max: 2, st: 0.05, f: ns },
    { k: 'th', min: -0.5, max: 2, st: 0.05, f: ns },
    { k: 'skew', min: -2, max: 2, st: 0.05, f: ns },
  ];
  const fMHz = (lf: number) => { const f = 10 ** lf; return f >= 1000 ? fmt(f / 1000, 2) + ' GHz' : fmt(f, f >= 100 ? 0 : 1) + ' MHz'; };
  $('fsl').innerHTML = sliderHTML(`${uid}-lf`, S.f[0], S.f[1]);
  $('psl').innerHTML = PSL.map((s) => sliderHTML(`${uid}-${s.k}`, S.params[s.k][0], S.params[s.k][1])).join('');
  const sync = () => {
    syncSlider(root, `${uid}-lf`, 1, 3, 0.005, P.lf, fMHz(P.lf));
    for (const s of PSL) syncSlider(root, `${uid}-${s.k}`, s.min, s.max, s.st, P[s.k], s.f(P[s.k]));
  };
  root.querySelector(`#${uid}-lf`)!.addEventListener('input', (e) => { P.lf = +(e.target as HTMLInputElement).value; refresh(); });
  PSL.forEach((s) => root.querySelector(`#${uid}-${s.k}`)!.addEventListener('input', (e) => {
    P[s.k] = +(e.target as HTMLInputElement).value;
    if (s.k === 'tlmin' && P.tlmin > P.tlmax) P.tlmax = P.tlmin;
    if (s.k === 'tlmax' && P.tlmin > P.tlmax) P.tlmin = P.tlmax;
    refresh();
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-pre]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.pre;
    Object.assign(P, DEF);
    if (k === 'fast') P.lf = Math.log10((1000 / (P.tcq + P.tlmax + P.tsu)) * 1.35);
    else if (k === 'hold') { P.skew = 0.9; P.tlmin = 0.1; }
    else if (k === 'help') { P.skew = 0.8; P.tlmin = 0.9; P.lf = Math.log10((1000 / (P.tcq + P.tlmax + P.tsu)) * 1.12); }
    tNow = range()[0]; playing = true; $('pl').textContent = S.play(true);
    refresh();
  }));
  $('rst').addEventListener('click', () => { Object.assign(P, DEF); refresh(); });
  $('pl').addEventListener('click', () => { playing = !playing; $('pl').textContent = S.play(playing); });
  let view: 'c' | 't' = 'c';
  const tabs = { c: $('t-c'), t: $('t-t') };
  function setView(v: 'c' | 't') {
    view = v;
    for (const k in tabs) tabs[k as 'c'].setAttribute('aria-selected', String(k === v));
    sv.style.display = v === 'c' ? 'block' : 'none';
    tv.style.display = v === 't' ? 'block' : 'none';
    $('cap').textContent = S.caps[v];
    drawTiming();
  }
  for (const k in tabs) tabs[k as 'c'].addEventListener('click', () => setView(k as 'c' | 't'));

  /* ---------- testi ---------- */
  const STC: Record<string, string> = { ok: 'var(--ok)', su: 'var(--warn)', ho: 'var(--acl)', both: 'var(--acl)' };
  function texts() {
    $('big').textContent = isFinite(M.fmax) ? fMHz(Math.log10(M.fmax)) : '∞';
    const bd = $('badge');
    bd.textContent = S.states[M.st]; bd.style.background = STC[M.st];
    const kvv = [ns(M.T), ns(M.su), ns(M.ho), ns(M.T + P.skew - P.tcq - P.tsu), ns(Math.max(0, P.th + P.skew - P.tcq))];
    $('kv').innerHTML = S.kv.map((k, i) => `<div><span>${k}</span><b style="${(i === 1 && M.su < 0) || (i === 2 && M.ho < 0) ? 'color:var(--acl)' : ''}">${kvv[i]}</b></div>`).join('');
    const t = S.explain(M.st, { T: fmt(M.T, 2), su: fmt(M.su, 2), ho: fmt(M.ho, 2), fmax: isFinite(M.fmax) ? fMHz(Math.log10(M.fmax)) : '∞', arr: fmt(M.arr, 2), req: fmt(M.req, 2), fast: fmt(M.fast, 2), hreq: fmt(M.hreq, 2) });
    $('eh').textContent = t[0];
    $('et').innerHTML = t.slice(1).map((x) => `<p>${x}</p>`).join('');
    $('ef').innerHTML = `${lang === 'it' ? 'margine di setup' : 'setup slack'} = T + t<sub>skew</sub> − (t<sub>CQ</sub> + t<sub>logica,max</sub> + t<sub>su</sub>) = ${fmt(M.su, 2)} ns<br>${lang === 'it' ? 'margine di hold' : 'hold slack'} = t<sub>CQ</sub> + t<sub>logica,min</sub> − (t<sub>h</sub> + t<sub>skew</sub>) = ${fmt(M.ho, 2)} ns<br>f<sub>max</sub> = 1 / (t<sub>CQ</sub> + t<sub>logica,max</sub> + t<sub>su</sub> − t<sub>skew</sub>)`.replace(/logica/g, lang === 'it' ? 'logica' : 'logic');
  }

  function refresh() {
    M = model();
    sync();
    const [lo, hi] = range();
    if (tNow < lo || tNow > hi) tNow = lo;
    texts(); drawCircuit(); updCircuit(tNow); drawTiming(); drawSlack(); drawBudget();
    saveState(KEY, [P]);
  }

  refresh();
  setView('c');
  const ro = new ResizeObserver(() => { drawTiming(); drawSlack(); drawBudget(); });
  ro.observe($('stage')); ro.observe($('sl')); ro.observe($('bu'));
  const vis = whenVisible(root);
  let last = performance.now();
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (vis.visible && playing) {
      const [lo, hi] = range();
      if (hold > 0) { hold -= dt; if (hold <= 0) tNow = lo; }
      else { tNow += ((hi - lo) / 9) * dt; if (tNow >= hi) { tNow = hi; hold = 1.2; } }
      if (view === 'c') updCircuit(tNow); else updCursor(tNow);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
