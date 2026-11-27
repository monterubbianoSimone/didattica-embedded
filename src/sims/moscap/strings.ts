import type { Lang } from '../../i18n';

/** Testi del simulatore del condensatore MOS. */
export function moscapStrings(lang: Lang) {
  const it = lang === 'it';
  return {
    tabs: it ? ['Modello 3D', 'Sezione verticale', 'Sezione orizzontale'] : ['3D model', 'Vertical section', 'Horizontal section'],
    fieldBtn: (on: boolean) => (it ? 'Campo E: ' + (on ? 'sì' : 'no') : 'E field: ' + (on ? 'on' : 'off')),
    cutBtn: (cut: boolean) => (it ? (cut ? 'Intero' : 'Spaccato') : cut ? 'Whole' : 'Cutaway'),
    center: it ? 'Centra' : 'Center',
    caps: {
      '3d': it ? 'Modello tagliato a metà: sulla faccia del taglio vedi cosa succede sotto il gate. Trascina per ruotare, rotella o pizzico per lo zoom.' : 'Model cut in half: the cut face shows what happens under the gate. Drag to rotate, scroll or pinch to zoom.',
      v: it ? 'Taglio verticale al centro del gate: è la faccia del modello 3D vista di fronte. Il contatto di substrato (B) è sul retro del wafer.' : 'Vertical cut through the middle of the gate: it is the face of the 3D model seen head-on. The substrate contact (B) is on the back of the wafer.',
      h: it ? "Taglio orizzontale appena sotto l'ossido, visto dall'alto: il colore sotto il gate mostra se la superficie è in accumulo, svuotata o invertita." : 'Horizontal cut just below the oxide, seen from above: the colour under the gate shows whether the surface is in accumulation, depleted or inverted.',
    },
    noGL: it ? 'Il tuo browser non mostra il 3D (WebGL non disponibile): usa le due sezioni.' : 'Your browser cannot show 3D (WebGL unavailable): use the two sections.',
    legend: [
      ['var(--p)', it ? 'substrato p' : 'p substrate'], ['var(--acl)', it ? 'strato di accumulo (lacune)' : 'accumulation layer (holes)'],
      ['var(--dep)', it ? 'regione svuotata' : 'depletion region'], ['var(--ch)', it ? 'strato di inversione (elettroni)' : 'inversion layer (electrons)'],
      ['var(--ox)', it ? 'ossido' : 'oxide'], ['var(--gate)', 'gate'], ['var(--met)', it ? 'contatti' : 'contacts'], ['var(--fld)', it ? 'campo elettrico' : 'electric field'],
      ['var(--e)', it ? 'elettroni' : 'electrons', 1], ['#fff', it ? 'lacune' : 'holes', 1, '#b03a48'],
    ] as [string, string, number?, string?][],
    bigLabel: it ? 'Capacità per unità di area' : 'Capacitance per unit area',
    bigSub: (pct: string, tot: string, a: string) => it ? `= ${pct}% di C<sub>ox</sub> · totale ${tot} pF sul gate di ${a} × ${a} µm` : `= ${pct}% of C<sub>ox</sub> · total ${tot} pF on a ${a} × ${a} µm gate`,
    freqTitle: it ? 'Frequenza del segnale di misura' : 'Measurement signal frequency',
    freq: it ? ['Bassa', 'Alta'] : ['Low', 'High'],
    presetsTitle: it ? 'Situazioni tipiche' : 'Typical situations',
    presets: it ? ['Accumulo', 'Banda piatta', 'Svuotamento', 'Inversione'] : ['Accumulation', 'Flat band', 'Depletion', 'Inversion'],
    sweep: it ? 'Spazzola V<sub>G</sub> (curva C–V)' : 'Sweep V<sub>G</sub> (C–V curve)',
    stop: it ? 'Ferma' : 'Stop',
    fieldsTitle: it ? 'Campi elettrici (frecce verdi nel disegno)' : 'Electric fields (green arrows in the drawing)',
    eqTitle: it ? 'Equazioni usate (soluzione esatta di Poisson in una dimensione)' : 'Equations used (exact one-dimensional Poisson solution)',
    cvTitle: it ? 'Curva C–V' : 'C–V curve',
    cvCap: it ? 'Capacità normalizzata a C<sub>ox</sub>. In bassa frequenza gli elettroni di inversione fanno in tempo a seguire il segnale e la capacità risale a C<sub>ox</sub>; in alta frequenza no, e resta al minimo.' : 'Capacitance normalised to C<sub>ox</sub>. At low frequency the inversion electrons keep up with the signal and the capacitance climbs back to C<sub>ox</sub>; at high frequency they cannot, and it stays at its minimum.',
    cvLow: it ? 'bassa frequenza' : 'low frequency',
    cvHigh: it ? 'alta frequenza' : 'high frequency',
    qTitle: it ? 'Dove stanno le cariche' : 'Where the charges are',
    qCap: it ? 'Cariche per unità di area. La carica sul gate è sempre uguale e opposta alla somma di quelle nel silicio: il condensatore resta neutro.' : 'Charges per unit area. The gate charge always equals minus the sum of the charges in the silicon: the capacitor stays neutral.',
    qRows: it ? ['Gate', 'Lacune accumulate', 'Ioni fissi (svuotamento)', 'Elettroni di inversione'] : ['Gate', 'Accumulated holes', 'Fixed ions (depletion)', 'Inversion electrons'],
    qAxis: it ? '← negativa · positiva →' : '← negative · positive →',
    epTitle: it ? 'Campo elettrico lungo la verticale' : 'Electric field along the vertical',
    epCap: it ? "Costante nell'ossido, salta di un fattore tre entrando nel silicio, poi cala fino a zero dove finisce la regione svuotata (o dopo pochi nanometri in accumulo)." : 'Constant in the oxide, it drops by a factor of three entering the silicon, then falls to zero where the depletion region ends (or within a few nanometres in accumulation).',
    epX: it ? 'profondità sotto il gate (nm)' : 'depth below the gate (nm)',
    epY: (u: string) => (it ? `E (${u}), + = verso il basso` : `E (${u}), + = downwards`),
    epOx: it ? 'ossido' : 'oxide',
    paramsTitle: it ? 'Parametri del dispositivo' : 'Device parameters',
    reset: it ? 'Ripristina valori predefiniti' : 'Restore defaults',
    footNote: it ? "Nei disegni lo spessore dell'ossido e degli strati di accumulo e inversione è esagerato per renderli visibili: nella realtà sono spessi pochi nanometri. La profondità della regione svuotata è calcolata e riportata in scala." : 'In the drawings the oxide and the accumulation and inversion layers are exaggerated to make them visible: in reality they are a few nanometres thick. The depletion depth is computed and drawn to scale.',
    volt: [
      { k: 'G', n: 'V<sub>G</sub>', d: 'gate', r: [-4, 5] },
      { k: 'B', n: 'V<sub>B</sub>', d: it ? 'substrato (body)' : 'substrate (body)', r: [-2, 0] },
    ],
    params: {
      NA: ['N<sub>A</sub>', it ? 'drogaggio substrato' : 'substrate doping'],
      tox: ['t<sub>ox</sub>', it ? 'spessore ossido' : 'oxide thickness'],
      VFB: ['V<sub>FB</sub>', it ? 'tensione di banda piatta' : 'flat-band voltage'],
      T: ['T', it ? 'temperatura' : 'temperature'],
      a: ['a', it ? 'lato del gate quadrato' : 'side of the square gate'],
    } as Record<string, [string, string]>,
    kv: it ? ['V<sub>GB</sub>', 'ψ<sub>s</sub> (piegamento)', 'V<sub>FB</sub>', 'V<sub>T</sub>', 'x<sub>d</sub> svuotamento', '2φ<sub>F</sub>'] : ['V<sub>GB</sub>', 'ψ<sub>s</sub> (band bending)', 'V<sub>FB</sub>', 'V<sub>T</sub>', 'x<sub>d</sub> depletion', '2φ<sub>F</sub>'],
    derived: it ? ['C<sub>ox</sub> = ε<sub>ox</sub>/t<sub>ox</sub>', 'C<sub>min</sub> (alta freq.)', 'φ<sub>F</sub>', 'V<sub>T</sub>', 'x<sub>d,max</sub>', 'n<sub>i</sub>', 'C<sub>ox</sub> totale'] : ['C<sub>ox</sub> = ε<sub>ox</sub>/t<sub>ox</sub>', 'C<sub>min</sub> (high freq.)', 'φ<sub>F</sub>', 'V<sub>T</sub>', 'x<sub>d,max</sub>', 'n<sub>i</sub>', 'total C<sub>ox</sub>'],
    regions: it
      ? { acc: 'Accumulo', fb: 'Banda piatta', dep: 'Svuotamento', wi: 'Inversione debole', si: 'Inversione forte' }
      : { acc: 'Accumulation', fb: 'Flat band', dep: 'Depletion', wi: 'Weak inversion', si: 'Strong inversion' } as Record<string, string>,
    secLabel: it
      ? { acc: "lacune accumulate sotto l'ossido", fb: 'banda piatta: nessuna carica', dep: 'regione svuotata: solo ioni fissi', wi: 'inversione debole', si: 'strato di inversione (elettroni)' }
      : { acc: 'holes accumulated under the oxide', fb: 'flat band: no charge', dep: 'depletion region: fixed ions only', wi: 'weak inversion', si: 'inversion layer (electrons)' } as Record<string, string>,
    secSub: it ? 'substrato p' : 'p substrate',
    secGateAbove: it ? 'gate (sopra il taglio)' : 'gate (above the cut)',
    secSide: (a: string) => (it ? `lato del gate = ${a} µm` : `gate side = ${a} µm`),

    explain(reg: string, c: { vgb: string; VFB: string; xd: string; psi: string; phiF: string; VT: string; xdmax: string; pctHF: string; hf: boolean }): [string, ...string[]] {
      const T: Record<string, string[]> = it ? {
        acc: ["Accumulo: le lacune si ammassano sotto l'ossido", `V<sub>GB</sub> = ${c.vgb} V è sotto la banda piatta (V<sub>FB</sub> = ${c.VFB} V): il gate è carico negativamente e <b>attira le lacune</b>, che sono i portatori maggioritari del substrato p. Si accumulano in uno strato sottilissimo appena sotto l'ossido.`, "Le due armature del condensatore sono quindi il gate e lo strato di lacune, separate solo dall'ossido: la capacità è praticamente C<sub>ox</sub> = ε<sub>ox</sub>/t<sub>ox</sub>, il valore massimo."],
        fb: ['Banda piatta: il substrato è neutro fino in superficie', "A V<sub>GB</sub> = V<sub>FB</sub> la tensione applicata compensa esattamente la differenza tra i materiali del gate e del substrato. Non c'è carica sul gate e nel silicio non c'è campo: lacune e ioni si compensano ovunque, anche in superficie.", "V<sub>FB</sub> non è zero perché gate e substrato sono materiali diversi (per esempio polisilicio n+ e silicio p): è come se ci fosse già una piccola pila tra i due."],
        dep: ['Svuotamento: le lacune vengono respinte', `V<sub>GB</sub> = ${c.vgb} V è sopra la banda piatta: il gate è carico positivamente e <b>respinge le lacune</b> dalla superficie. Restano solo gli ioni di boro, negativi e fissi nel reticolo: la regione svuotata, profonda ${c.xd} nm.`, "Gli ioni sono la carica negativa che bilancia il gate. Più alzi V<sub>G</sub>, più la regione si allarga e più la capacità scende: è come se l'armatura inferiore si allontanasse dal gate."],
        wi: ['Inversione debole: arrivano i primi elettroni', `Il piegamento ψ<sub>s</sub> = ${c.psi} V ha superato φ<sub>F</sub> = ${c.phiF} V: in superficie gli elettroni sono ormai più delle lacune. Sono ancora pochi, ma il silicio sotto l'ossido si sta "invertendo" da p a n.`, 'La carica che bilancia il gate è ancora quasi tutta fatta di ioni fissi.'],
        si: ["Inversione forte: sotto l'ossido c'è uno strato n", `V<sub>GB</sub> = ${c.vgb} V supera la soglia V<sub>T</sub> = ${c.VT} V: il gate attira tanti elettroni da formare uno <b>strato di inversione</b>, cioè silicio che si comporta da tipo n. In un MOSFET questo strato è il canale.`, `Da qui in poi la regione svuotata smette di crescere (resta a circa ${c.xdmax} nm): ogni carica in più sul gate è bilanciata da elettroni in più nello strato, non da altri ioni.`, c.hf ? `<b>Alta frequenza:</b> in un condensatore MOS gli elettroni vengono solo dalla generazione termica, che è lenta. Se il segnale di misura oscilla troppo in fretta, non fanno in tempo a seguirlo: risponde solo il bordo della regione svuotata e la capacità resta al minimo, ${c.pctHF}% di C<sub>ox</sub>.` : "<b>Bassa frequenza:</b> gli elettroni fanno in tempo a seguire il segnale, quindi l'armatura inferiore torna a essere lo strato sotto l'ossido e la capacità risale verso C<sub>ox</sub>."],
      } : {
        acc: ['Accumulation: holes pile up under the oxide', `V<sub>GB</sub> = ${c.vgb} V is below flat band (V<sub>FB</sub> = ${c.VFB} V): the gate is negatively charged and <b>attracts holes</b>, the majority carriers of the p substrate. They accumulate in a very thin layer just below the oxide.`, 'The two plates of the capacitor are therefore the gate and the hole layer, separated only by the oxide: the capacitance is practically C<sub>ox</sub> = ε<sub>ox</sub>/t<sub>ox</sub>, its maximum.'],
        fb: ['Flat band: the substrate is neutral right up to the surface', 'At V<sub>GB</sub> = V<sub>FB</sub> the applied voltage exactly cancels the difference between the gate and substrate materials. There is no charge on the gate and no field in the silicon: holes and ions balance everywhere, including at the surface.', 'V<sub>FB</sub> is not zero because gate and substrate are different materials (for example n+ polysilicon and p silicon): it is as if a small battery already sat between them.'],
        dep: ['Depletion: the holes are pushed away', `V<sub>GB</sub> = ${c.vgb} V is above flat band: the gate is positively charged and <b>repels holes</b> from the surface. Only the boron ions remain, negative and fixed in the lattice: the depletion region, ${c.xd} nm deep.`, 'The ions are the negative charge that balances the gate. The higher V<sub>G</sub>, the wider the region and the lower the capacitance: it is as if the bottom plate moved away from the gate.'],
        wi: ['Weak inversion: the first electrons arrive', `The band bending ψ<sub>s</sub> = ${c.psi} V has passed φ<sub>F</sub> = ${c.phiF} V: at the surface electrons now outnumber holes. There are still few of them, but the silicon under the oxide is "inverting" from p to n.`, 'The charge balancing the gate is still almost entirely fixed ions.'],
        si: ['Strong inversion: there is an n layer under the oxide', `V<sub>GB</sub> = ${c.vgb} V exceeds the threshold V<sub>T</sub> = ${c.VT} V: the gate attracts so many electrons that they form an <b>inversion layer</b>, silicon that behaves as n type. In a MOSFET this layer is the channel.`, `From here on the depletion region stops growing (it stays at about ${c.xdmax} nm): every extra charge on the gate is balanced by extra electrons in the layer, not by more ions.`, c.hf ? `<b>High frequency:</b> in a MOS capacitor the electrons come only from thermal generation, which is slow. If the measurement signal oscillates too fast they cannot follow it: only the edge of the depletion region responds and the capacitance stays at its minimum, ${c.pctHF}% of C<sub>ox</sub>.` : '<b>Low frequency:</b> the electrons have time to follow the signal, so the bottom plate is once again the layer under the oxide and the capacitance climbs back towards C<sub>ox</sub>.'],
      };
      return T[reg] as [string, ...string[]];
    },

    fields(c: { Eox: number; Es: number; Eoxs: string; Ess: string; acc: boolean; LD: string; hasXd: boolean; Ed0: string; xd: string }) {
      const v = (x: number) => (x > 0 ? (it ? 'verso il basso' : 'downwards') : x < 0 ? (it ? "verso l'alto" : 'upwards') : it ? 'nullo' : 'zero');
      const r: [string, string, string][] = [
        [it ? "Nell'ossido" : 'In the oxide', c.Eoxs, v(c.Eox) + (c.Eox > 0 ? (it ? ': dal gate positivo verso il silicio' : ': from the positive gate towards the silicon') : c.Eox < 0 ? (it ? ': dal silicio verso il gate negativo' : ': from the silicon towards the negative gate') : '')],
        [it ? "Nel silicio, appena sotto l'ossido" : 'In the silicon, just below the oxide', c.Ess, it ? `${v(c.Es)}; è E_ox × ε_ox/ε_si ≈ E_ox/3, perché il silicio ha costante dielettrica tre volte più alta` : `${v(c.Es)}; it is E_ox × ε_ox/ε_si ≈ E_ox/3, because silicon has a dielectric constant three times higher`],
      ];
      if (c.acc) r.push([it ? 'Spessore dello strato di accumulo' : 'Accumulation layer thickness', '≈ ' + c.LD + ' nm', it ? 'il campo si annulla entro poche lunghezze di Debye' : 'the field vanishes within a few Debye lengths']);
      else if (c.hasXd) r.push([it ? 'Sul fondo dello strato di inversione' : 'At the bottom of the inversion layer', c.Ed0, it ? `poi cala linearmente fino a zero a x_d = ${c.xd} nm` : `then falls linearly to zero at x_d = ${c.xd} nm`]);
      return r;
    },
    fieldsNote: it ? 'Il campo va dalle cariche positive alle negative: dal gate alle cariche del silicio, o viceversa. Nel substrato neutro, oltre la regione svuotata, è zero.' : 'The field points from positive to negative charges: from the gate to the charges in the silicon, or the other way round. In the neutral substrate, beyond the depletion region, it is zero.',
  };
}
export type MoscapStrings = ReturnType<typeof moscapStrings>;
