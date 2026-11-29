import type { Lang } from '../../i18n';

/** Testi del simulatore del diodo a giunzione pn. */
export function diodeStrings(lang: Lang) {
  const it = lang === 'it';
  return {
    tabs: it ? ['Modello 3D', 'Sezione', 'Bande di energia'] : ['3D model', 'Section', 'Energy bands'],
    fieldBtn: (on: boolean) => (it ? 'Campo E: ' + (on ? 'sì' : 'no') : 'E field: ' + (on ? 'on' : 'off')),
    cutBtn: (cut: boolean) => (it ? (cut ? 'Intero' : 'Spaccato') : cut ? 'Whole' : 'Cutaway'),
    center: it ? 'Centra' : 'Center',
    caps: {
      '3d': it
        ? 'Diodo tagliato a metà: a sinistra la zona p (anodo), a destra la zona n (catodo). Trascina per ruotare, rotella o pizzico per lo zoom.'
        : 'Diode cut in half: the p region (anode) on the left, the n region (cathode) on the right. Drag to rotate, scroll or pinch to zoom.',
      v: it
        ? 'La faccia del taglio vista di fronte, con il generatore che applica la tensione V tra anodo e catodo.'
        : 'The cut face seen head-on, with the source applying the voltage V between anode and cathode.',
      b: it
        ? "Energia degli elettroni lungo il diodo. Le bande scendono passando dalla zona p alla zona n: è il gradino che gli elettroni dovrebbero risalire. La tensione applicata lo alza o lo abbassa."
        : 'Electron energy along the diode. The bands drop going from the p region to the n region: that is the step electrons would have to climb. The applied voltage raises or lowers it.',
    },
    noGL: it ? 'Il tuo browser non mostra il 3D (WebGL non disponibile): usa la sezione e le bande.' : 'Your browser cannot show 3D (WebGL unavailable): use the section and the bands.',
    legend: [
      ['var(--p)', it ? 'zona p (neutra)' : 'p region (neutral)'], ['var(--pdep)', it ? 'zona p svuotata (ioni −)' : 'depleted p region (− ions)'],
      ['var(--ndep)', it ? 'zona n svuotata (ioni +)' : 'depleted n region (+ ions)'], ['var(--n)', it ? 'zona n (neutra)' : 'n region (neutral)'],
      ['var(--met)', it ? 'contatti' : 'contacts'], ['var(--fld)', it ? 'campo elettrico' : 'electric field'],
      ['#fff', it ? 'lacune' : 'holes', 1, '#b03a48'], ['var(--e)', it ? 'elettroni' : 'electrons', 1],
    ] as [string, string, number?, string?][],
    bigLabel: it ? 'Corrente nel diodo I' : 'Diode current I',
    volt: ['V', it ? 'tensione applicata (anodo − catodo)' : 'applied voltage (anode − cathode)'],
    presetsTitle: it ? 'Situazioni tipiche' : 'Typical situations',
    presets: it ? ['Equilibrio', 'Diretta 0,6 V', 'Diretta 0,75 V', 'Inversa −5 V', 'Breakdown'] : ['Equilibrium', 'Forward 0.6 V', 'Forward 0.75 V', 'Reverse −5 V', 'Breakdown'],
    sweep: it ? 'Spazzola V (curva I–V)' : 'Sweep V (I–V curve)',
    stop: it ? 'Ferma' : 'Stop',
    kv: it
      ? ['V<sub>D</sub> sulla giunzione', 'V<sub>bi</sub> built-in', 'W regione svuotata', 'x<sub>p</sub> | x<sub>n</sub>', 'E<sub>max</sub>', 'C<sub>j</sub> giunzione']
      : ['V<sub>D</sub> on the junction', 'V<sub>bi</sub> built-in', 'W depletion width', 'x<sub>p</sub> | x<sub>n</sub>', 'E<sub>max</sub>', 'C<sub>j</sub> junction'],
    regions: it
      ? { eq: 'Equilibrio', fwd: 'Polarizzazione diretta', rev: 'Polarizzazione inversa', bd: 'Breakdown' }
      : { eq: 'Equilibrium', fwd: 'Forward bias', rev: 'Reverse bias', bd: 'Breakdown' } as Record<string, string>,
    params: {
      NA: ['N<sub>A</sub>', it ? 'drogaggio zona p' : 'p-region doping'],
      ND: ['N<sub>D</sub>', it ? 'drogaggio zona n' : 'n-region doping'],
      T: ['T', it ? 'temperatura' : 'temperature'],
      VBR: ['V<sub>BR</sub>', it ? 'tensione di breakdown' : 'breakdown voltage'],
      tau: ['τ', it ? 'vita media dei portatori' : 'carrier lifetime'],
      a: ['a', it ? 'lato della giunzione quadrata' : 'side of the square junction'],
      Rs: ['R<sub>s</sub>', it ? 'resistenza serie' : 'series resistance'],
    } as Record<string, [string, string]>,
    paramsTitle: it ? 'Parametri del diodo' : 'Diode parameters',
    reset: it ? 'Ripristina valori predefiniti' : 'Restore defaults',
    sec: it
      ? { p: 'zona p', n: 'zona n', anode: 'anodo', cathode: 'catodo', dep: 'regione svuotata', W: 'W' }
      : { p: 'p region', n: 'n region', anode: 'anode', cathode: 'cathode', dep: 'depletion region', W: 'W' },
    bands: it
      ? { x: 'posizione', ec: 'E<tspan dy="3" font-size="10">c</tspan>', ev: 'E<tspan dy="3" font-size="10">v</tspan>', efn: 'E<tspan dy="3" font-size="10">Fn</tspan>', efp: 'E<tspan dy="3" font-size="10">Fp</tspan>', step: 'gradino' }
      : { x: 'position', ec: 'E<tspan dy="3" font-size="10">c</tspan>', ev: 'E<tspan dy="3" font-size="10">v</tspan>', efn: 'E<tspan dy="3" font-size="10">Fn</tspan>', efp: 'E<tspan dy="3" font-size="10">Fp</tspan>', step: 'step' },
    ivTitle: it ? 'Curva corrente–tensione' : 'Current–voltage curve',
    ivCap: it
      ? 'In diretta la corrente cresce in modo esponenziale (finché la resistenza serie non la limita); in inversa resta minuscola fino al breakdown. Con la scala logaritmica si vede anche la piccola corrente inversa.'
      : 'Forward, the current grows exponentially (until the series resistance limits it); reverse, it stays tiny until breakdown. The log scale also shows the small reverse current.',
    ivScale: it ? ['Lineare', 'Logaritmica'] : ['Linear', 'Logarithmic'],
    prTitle: it ? 'Carica, campo e potenziale nella giunzione' : 'Charge, field and potential across the junction',
    prCap: it
      ? 'Gli ioni scoperti (carica ρ) creano il campo E, massimo proprio sul confine; integrando il campo si ottiene il gradino di potenziale V<sub>bi</sub> − V<sub>D</sub>.'
      : 'The uncovered ions (charge ρ) create the field E, largest right at the boundary; integrating the field gives the potential step V<sub>bi</sub> − V<sub>D</sub>.',
    prRows: it ? ['carica ρ', 'campo E', 'potenziale'] : ['charge ρ', 'field E', 'potential'],
    prX: it ? 'posizione (nm), 0 = confine p|n' : 'position (nm), 0 = p|n boundary',
    eqTitle: it ? 'Equazioni usate' : 'Equations used',

    explain(reg: string, c: { V: string; Vd: string; Vbi: string; W: string; Wtxt: string; I: string; Is: string; step: string; VBR: string; Emax: string; Rs: string; drop: string; fwdOn: boolean }): [string, ...string[]] {
      const T: Record<string, string[]> = it ? {
        eq: ['Equilibrio: la giunzione si è fermata da sola', `Appena messi a contatto, elettroni della zona n e lacune della zona p si sono sparsi oltre il confine e si sono ricombinati. Vicino al confine sono rimasti solo gli <b>ioni fissi</b>: negativi dal lato p, positivi dal lato n. È la regione svuotata, larga ${c.W}.`, `Gli ioni creano un campo elettrico (fino a ${c.Emax}) che respinge i portatori che vorrebbero ancora attraversare. Il risultato è un gradino di potenziale V<sub>bi</sub> = ${c.Vbi} V: diffusione e campo si bilanciano e la corrente totale è zero.`],
        fwd: ['Diretta: il gradino si abbassa e la corrente passa', `Con V = ${c.V} V l'anodo (p) è più alto del catodo (n): la tensione esterna si oppone al campo interno. Il gradino scende da ${c.Vbi} a ${c.step} V e la regione svuotata si restringe a ${c.W}.`, c.fwdOn ? `Le lacune della zona p e gli elettroni della zona n ora superano il gradino in massa: attraversano il confine, diventano portatori minoritari dall'altra parte e lì si ricombinano. Dai contatti ne arrivano sempre di nuovi: scorre una corrente di ${c.I}.` : `Il gradino è ancora alto: passano pochi portatori e la corrente è solo ${c.I}. Nel silicio il diodo comincia a condurre davvero intorno a 0,5–0,7 V.`, ...(c.drop ? [`Sulla resistenza serie R<sub>s</sub> = ${c.Rs} cadono ${c.drop} V: alla giunzione arrivano solo V<sub>D</sub> = ${c.Vd} V. Per questo ad alta corrente la curva smette di essere esponenziale e diventa quasi una retta.`] : [])],
        rev: ['Inversa: il gradino si alza e quasi niente passa', `Con V = ${c.V} V il catodo (n) è più alto dell'anodo (p): la tensione esterna si somma al campo interno. Il gradino sale a ${c.step} V e la regione svuotata si allarga a ${c.W}, con il campo che arriva a ${c.Emax}.`, `I portatori maggioritari non riescono più a passare. Scorre solo la corrente dei pochi portatori minoritari creati dal calore vicino alla giunzione, che il campo trascina dall'altra parte: ${c.I}, quasi indipendente dalla tensione.`],
        bd: ['Breakdown: il campo è così forte da strappare elettroni ai legami', `A V = ${c.V} V si supera la tensione di breakdown V<sub>BR</sub> = ${c.VBR} V. Il campo nella regione svuotata (${c.Emax}) accelera i pochi portatori così tanto che, urtando gli atomi, ne liberano altri: è l'effetto <b>valanga</b> (o, nei diodi molto drogati, l'effetto Zener).`, `La corrente inversa cresce di colpo (${c.I}) mentre la tensione resta quasi ferma: è il principio dei diodi Zener usati come riferimento di tensione. Un diodo normale invece in breakdown si scalda e può rompersi.`],
      } : {
        eq: ['Equilibrium: the junction stopped by itself', `As soon as they touched, electrons from the n region and holes from the p region spread across the boundary and recombined. Near the boundary only the <b>fixed ions</b> are left: negative on the p side, positive on the n side. That is the depletion region, ${c.W} wide.`, `The ions create an electric field (up to ${c.Emax}) that pushes back the carriers that would still like to cross. The result is a potential step V<sub>bi</sub> = ${c.Vbi} V: diffusion and field balance and the total current is zero.`],
        fwd: ['Forward: the step gets lower and current flows', `With V = ${c.V} V the anode (p) is above the cathode (n): the external voltage opposes the internal field. The step drops from ${c.Vbi} to ${c.step} V and the depletion region narrows to ${c.W}.`, c.fwdOn ? `Holes from the p region and electrons from the n region now climb the step in large numbers: they cross the boundary, become minority carriers on the other side and recombine there. The contacts keep supplying new ones: a current of ${c.I} flows.` : `The step is still high: few carriers get across and the current is only ${c.I}. In silicon the diode really starts conducting around 0.5–0.7 V.`, ...(c.drop ? [`The series resistance R<sub>s</sub> = ${c.Rs} drops ${c.drop} V: only V<sub>D</sub> = ${c.Vd} V reaches the junction. That is why at high current the curve stops being exponential and becomes almost a straight line.`] : [])],
        rev: ['Reverse: the step gets higher and almost nothing flows', `With V = ${c.V} V the cathode (n) is above the anode (p): the external voltage adds to the internal field. The step rises to ${c.step} V and the depletion region widens to ${c.W}, with the field reaching ${c.Emax}.`, `Majority carriers can no longer cross. Only the current of the few minority carriers created by heat near the junction flows, swept across by the field: ${c.I}, almost independent of the voltage.`],
        bd: ['Breakdown: the field is strong enough to tear electrons out of bonds', `At V = ${c.V} V the breakdown voltage V<sub>BR</sub> = ${c.VBR} V is exceeded. The field in the depletion region (${c.Emax}) accelerates the few carriers so much that, hitting atoms, they free more: this is the <b>avalanche</b> effect (or, in very heavily doped diodes, the Zener effect).`, `The reverse current shoots up (${c.I}) while the voltage barely moves: this is how Zener diodes work as voltage references. An ordinary diode in breakdown heats up and can be destroyed.`],
      };
      return T[reg] as [string, ...string[]];
    },
  };
}
export type DiodeStrings = ReturnType<typeof diodeStrings>;
