import type { Lang } from '../../i18n';

/** Testi del simulatore MOSFET. PM = PMOS. Le funzioni ricevono valori già formattati. */
export function mosfetStrings(lang: Lang, PM: boolean) {
  const it = lang === 'it';
  const sb = (t: string) => `V<sub>${t}</sub>`;
  const gs = sb(PM ? 'SG' : 'GS'), ds = sb(PM ? 'SD' : 'DS'), bs = sb(PM ? 'BS' : 'SB');
  const vt = PM ? '|V<sub>T</sub>|' : 'V<sub>T</sub>';
  const vt0 = PM ? '|V<sub>T0</sub>|' : 'V<sub>T0</sub>';
  const ID = PM ? 'I<sub>SD</sub>' : 'I<sub>D</sub>';
  const car = it ? (PM ? 'le lacune' : 'gli elettroni') : PM ? 'holes' : 'electrons';

  return {
    sym: { gs, ds, bs, vt, vt0, ID, gsPlain: PM ? 'SG' : 'GS', dsPlain: PM ? 'SD' : 'DS', mu: PM ? 'μ<sub>p</sub>' : 'μ<sub>n</sub>' },
    well: PM ? 'p+' : 'n+',
    chType: PM ? 'p' : 'n',
    tabs: it ? ['Modello 3D', 'Sezione verticale', 'Sezione orizzontale'] : ['3D model', 'Vertical section', 'Horizontal section'],
    fieldBtn: (on: boolean) => (it ? 'Campo E: ' + (on ? 'sì' : 'no') : 'E field: ' + (on ? 'on' : 'off')),
    cutBtn: (cut: boolean) => (it ? (cut ? 'Intero' : 'Spaccato') : cut ? 'Whole' : 'Cutaway'),
    cutTitle: it ? 'Mostra il dispositivo intero o tagliato a metà' : 'Show the whole device or cut in half',
    center: it ? 'Centra' : 'Center',
    caps: {
      '3d': it
        ? "Modello tagliato a metà della larghezza W: si vede l'interno sulla faccia del taglio. Trascina per ruotare, rotella o pizzico per lo zoom."
        : 'Model cut in half across the width W: the inside shows on the cut face. Drag to rotate, scroll or pinch to zoom.',
      v: it
        ? 'Taglio verticale lungo la lunghezza del canale, a metà della larghezza W: è la faccia del modello 3D vista di fronte.'
        : 'Vertical cut along the channel length, halfway across the width W: it is the face of the 3D model seen head-on.',
      h: it
        ? `Taglio orizzontale appena sotto l'ossido, visto dall'alto: l'intensità del colore del canale è la densità di ${PM ? 'lacune' : 'elettroni'}. Il gate (tratteggiato) sta sopra il piano di taglio.`
        : `Horizontal cut just below the oxide, seen from above: the channel colour intensity is the ${PM ? 'hole' : 'electron'} density. The gate (dashed) lies above the cut plane.`,
    },
    noGL: it
      ? 'Il tuo browser non mostra il 3D (WebGL non disponibile): usa le due sezioni.'
      : 'Your browser cannot show 3D (WebGL unavailable): use the two sections.',
    legend: (PM
      ? [['var(--p)', it ? 'substrato n (n-well)' : 'n substrate (n-well)'], ['var(--dep)', it ? 'regione svuotata' : 'depletion region'], ['var(--n)', 'p+ (source, drain)'], ['var(--ch)', it ? 'canale p' : 'p channel'], ['var(--ox)', it ? 'ossido' : 'oxide'], ['var(--gate)', 'gate'], ['var(--met)', it ? 'contatti' : 'contacts'], ['var(--fld)', it ? 'campo elettrico' : 'electric field'], ['var(--e)', it ? 'lacune' : 'holes', 1, 'var(--es)'], ['var(--h)', it ? 'elettroni' : 'electrons', 1]]
      : [['var(--p)', it ? 'substrato p' : 'p substrate'], ['var(--dep)', it ? 'regione svuotata' : 'depletion region'], ['var(--n)', 'n+ (source, drain)'], ['var(--ch)', it ? 'canale n' : 'n channel'], ['var(--ox)', it ? 'ossido' : 'oxide'], ['var(--gate)', 'gate'], ['var(--met)', it ? 'contatti' : 'contacts'], ['var(--fld)', it ? 'campo elettrico' : 'electric field'], ['var(--e)', it ? 'elettroni' : 'electrons', 1], ['var(--h)', it ? 'lacune' : 'holes', 1, 'var(--hs)']]) as [string, string, number?, string?][],
    bigLabel: PM ? (it ? 'Corrente dal source al drain I<sub>SD</sub>' : 'Source-to-drain current I<sub>SD</sub>') : it ? 'Corrente di drain I<sub>D</sub>' : 'Drain current I<sub>D</sub>',
    presetsTitle: it ? 'Situazioni tipiche' : 'Typical situations',
    presets: it ? ['Spento', 'Lineare', 'Saturazione', 'Ruoli scambiati'] : ['Off', 'Linear', 'Saturation', 'Swapped roles'],
    switchCap: PM
      ? it ? 'Interruttore: gate a 0 V, body a V<sub>DD</sub>, D = ingresso, S = uscita su C<sub>L</sub>' : 'Switch: gate at 0 V, body at V<sub>DD</sub>, D = input, S = output on C<sub>L</sub>'
      : it ? 'Interruttore: gate a V<sub>DD</sub>, D = ingresso, S = uscita su C<sub>L</sub>' : 'Switch: gate at V<sub>DD</sub>, D = input, S = output on C<sub>L</sub>',
    pass1: it ? 'Passa un 1' : 'Pass a 1',
    pass0: it ? 'Passa uno 0' : 'Pass a 0',
    stop: it ? 'Ferma' : 'Stop',
    fieldsTitle: it ? 'Campi elettrici (frecce verdi nel disegno)' : 'Electric fields (green arrows in the drawing)',
    modelTitle: it ? 'Modello usato (livello 1, Shichman–Hodges con effetto body)' : 'Model used (level 1, Shichman–Hodges with body effect)',
    ivTitle: PM ? (it ? 'Caratteristiche I<sub>SD</sub>–V<sub>SD</sub>' : 'I<sub>SD</sub>–V<sub>SD</sub> characteristics') : it ? 'Caratteristiche I<sub>D</sub>–V<sub>DS</sub>' : 'I<sub>D</sub>–V<sub>DS</sub> characteristics',
    ivCap: it
      ? 'Una curva per vari valori della tensione di comando, quella attuale in blu. Il punto è dove lavora il transistor ora; la linea tratteggiata separa la regione lineare (a sinistra) dalla saturazione.'
      : 'One curve for several values of the control voltage, the current one in blue. The dot is where the transistor is working now; the dashed line separates the linear region (left) from saturation.',
    trTitle: it ? "Transitorio dell'interruttore" : 'Switch transient',
    trIdle: it
      ? "Premi «Passa un 1» o «Passa uno 0»: l'uscita (S) carica o scarica il condensatore C<sub>L</sub> attraverso il transistor."
      : 'Press “Pass a 1” or “Pass a 0”: the output (S) charges or discharges capacitor C<sub>L</sub> through the transistor.',
    trEmpty: it ? 'Avvia una simulazione dal pannello' : 'Start a simulation from the panel',
    axTime: it ? 'tempo (ns)' : 'time (ns)',
    axVout: it ? 'V uscita (V)' : 'V out (V)',
    paramsTitle: it ? 'Parametri del dispositivo' : 'Device parameters',
    reset: it ? 'Ripristina valori predefiniti' : 'Restore defaults',
    footNote: it
      ? "Nei disegni lo spessore dell'ossido e del canale è esagerato per renderli visibili: nella realtà il canale è spesso pochi nanometri. Le profondità delle regioni svuotate sono calcolate e poi riportate in scala."
      : 'In the drawings the oxide and channel thickness is exaggerated to make them visible: in reality the channel is a few nanometres thick. Depletion depths are computed and then drawn to scale.',
    volt: [
      { k: 'G', n: 'V<sub>G</sub>', d: 'gate' },
      { k: 'D', n: 'V<sub>D</sub>', d: 'drain' },
      { k: 'S', n: 'V<sub>S</sub>', d: 'source' },
      { k: 'B', n: 'V<sub>B</sub>', d: PM ? (it ? 'n-well (body)' : 'n-well (body)') : it ? 'substrato (body)' : 'substrate (body)' },
    ],
    params: {
      VDD: [ 'V<sub>DD</sub>', it ? 'alimentazione' : 'supply'],
      VT0: [vt0, it ? `soglia a ${bs} = 0` : `threshold at ${bs} = 0`],
      NA: [PM ? 'N<sub>D</sub>' : 'N<sub>A</sub>', it ? 'drogaggio substrato' : 'substrate doping'],
      tox: ['t<sub>ox</sub>', it ? 'spessore ossido' : 'oxide thickness'],
      mu: [PM ? 'μ<sub>p</sub>' : 'μ<sub>n</sub>', PM ? (it ? 'mobilità lacune' : 'hole mobility') : it ? 'mobilità elettroni' : 'electron mobility'],
      W: ['W', it ? 'larghezza canale' : 'channel width'],
      L: ['L', it ? 'lunghezza canale' : 'channel length'],
      lam: ['λ', it ? 'modulazione lunghezza canale' : 'channel-length modulation'],
      CL: ['C<sub>L</sub>', it ? 'carico in uscita' : 'output load'],
      T: ['T', it ? 'temperatura' : 'temperature'],
    } as Record<string, [string, string]>,
    regions: {
      off: it ? 'Interdizione' : 'Cut-off',
      lin: it ? 'Regione lineare' : 'Linear region',
      sat: it ? 'Saturazione' : 'Saturation',
    } as Record<string, string>,
    regionHead: {
      off: it ? ': il transistor è spento' : ': the transistor is off',
      lin: it ? ': il canale arriva fino al drain' : ': the channel reaches the drain',
      sat: it ? ': il canale si strozza vicino al drain' : ': the channel pinches off near the drain',
    } as Record<string, string>,
    actsSource: it ? 'Fa da source' : 'Acts as source',
    swapped: it ? ' (scambio)' : ' (swapped)',
    roleS: it ? 'fa da drain' : 'acts as drain',
    roleD: it ? 'fa da source' : 'acts as source',
    secGate: 'gate',
    secSub: PM ? (it ? 'substrato n (n-well)' : 'n substrate (n-well)') : it ? 'substrato p' : 'p substrate',
    secChannel: it ? `canale ${PM ? 'p' : 'n'}` : `${PM ? 'p' : 'n'} channel`,
    secPinch: it ? 'canale strozzato (pinch-off)' : 'pinched-off channel',
    secGateAbove: it ? 'gate (sopra il taglio)' : 'gate (above the cut)',

    /** Paragrafi della spiegazione dinamica. */
    explain(c: {
      swap: boolean; VD: string; VS: string; VSB: number; VSBs: string; VT0s: string; VTs: string; reg: string;
      VGS: number; VGSs: string; VDS: number; VDSs: string; Vovs: string; diffs: string; Isub: string;
    }) {
      const p: string[] = [];
      const hi = it ? (PM ? 'più alto' : 'più basso') : PM ? 'higher' : 'lower';
      p.push(
        c.swap
          ? it
            ? `<b>D è ${hi} di S</b> (${c.VD} V contro ${c.VS} V): i ruoli si scambiano. D fa da source e tutte le tensioni si misurano da lui; ${car} partono da D e vanno verso S.`
            : `<b>D is ${hi} than S</b> (${c.VD} V vs ${c.VS} V): the roles swap. D acts as the source and all voltages are measured from it; ${car} leave D and travel to S.`
          : it
            ? `Il terminale ${hi} è <b>S</b> (${c.VS} V), quindi fa da source: le tensioni si misurano da lì e ${car} partono da S verso D.`
            : `The ${hi} terminal is <b>S</b> (${c.VS} V), so it acts as the source: voltages are measured from there and ${car} travel from S to D.`,
      );
      if (c.VSB > 0.01)
        p.push(
          PM
            ? it ? `Il substrato n sta ${c.VSBs} V sopra il source: per <b>effetto body</b> la soglia sale da ${vt0} = ${c.VT0s} V a ${vt} = ${c.VTs} V.` : `The n substrate is ${c.VSBs} V above the source: through the <b>body effect</b> the threshold rises from ${vt0} = ${c.VT0s} V to ${vt} = ${c.VTs} V.`
            : it ? `Il source sta ${c.VSBs} V sopra il substrato: per <b>effetto body</b> la soglia sale da ${vt0} = ${c.VT0s} V a ${vt} = ${c.VTs} V.` : `The source sits ${c.VSBs} V above the substrate: through the <b>body effect</b> the threshold rises from ${vt0} = ${c.VT0s} V to ${vt} = ${c.VTs} V.`,
        );
      if (c.reg === 'off') {
        if (PM)
          p.push(it
            ? `${gs} = ${c.VGSs} V è sotto la soglia ${vt} = ${c.VTs} V: il gate non è abbastanza più basso del source. ${c.VGS > 0 ? 'Respinge gli elettroni e crea una regione svuotata, ma non' : 'Non'} attira abbastanza lacune da formare il canale: tra source e drain resta substrato n. Passa solo una minuscola corrente di sottosoglia (${c.Isub}).`
            : `${gs} = ${c.VGSs} V is below the threshold ${vt} = ${c.VTs} V: the gate is not far enough below the source. ${c.VGS > 0 ? 'It repels electrons and creates a depletion region, but does not' : 'It does not'} attract enough holes to form a channel: n substrate remains between source and drain. Only a tiny subthreshold current flows (${c.Isub}).`);
        else
          p.push(it
            ? `${gs} = ${c.VGSs} V è sotto la soglia ${vt} = ${c.VTs} V. Il gate ${c.VGS > 0 ? 'respinge le lacune e crea una regione svuotata, ma non' : 'non'} attira abbastanza elettroni da formare il canale: tra source e drain resta substrato p. Passa solo una minuscola corrente di sottosoglia (${c.Isub}).`
            : `${gs} = ${c.VGSs} V is below the threshold ${vt} = ${c.VTs} V. The gate ${c.VGS > 0 ? 'repels holes and creates a depletion region, but does not' : 'does not'} attract enough electrons to form a channel: p substrate remains between source and drain. Only a tiny subthreshold current flows (${c.Isub}).`);
      } else {
        p.push(PM
          ? it ? `Il gate sta ${c.VGSs} V sotto il source e supera la soglia di V<sub>ov</sub> = ${c.Vovs} V: la carica negativa sul gate respinge gli elettroni del substrato n e attira lacune, soprattutto dal source p+. Sotto l'ossido si forma uno strato p, il <b>canale</b>, che collega source e drain.` : `The gate sits ${c.VGSs} V below the source and exceeds the threshold by V<sub>ov</sub> = ${c.Vovs} V: the negative charge on the gate repels the electrons of the n substrate and attracts holes, mostly from the p+ source. Under the oxide a p layer forms, the <b>channel</b>, connecting source and drain.`
          : it ? `${gs} = ${c.VGSs} V supera la soglia di V<sub>ov</sub> = ${c.Vovs} V: la carica positiva sul gate respinge le lacune e attira elettroni, soprattutto dal source. Sotto l'ossido si forma uno strato n, il <b>canale</b>, che collega source e drain.` : `${gs} = ${c.VGSs} V exceeds the threshold by V<sub>ov</sub> = ${c.Vovs} V: the positive charge on the gate repels holes and attracts electrons, mostly from the source. Under the oxide an n layer forms, the <b>channel</b>, connecting source and drain.`);
        if (c.VDS < 0.005)
          p.push(it ? `${ds} = 0: il canale è uniforme ma non c'è nessuna spinta, quindi non scorre corrente.` : `${ds} = 0: the channel is uniform but nothing pushes the carriers, so no current flows.`);
        else if (c.reg === 'lin')
          p.push(it
            ? `${ds} = ${c.VDSs} V è minore di V<sub>ov</sub>: anche al lato drain la differenza gate-canale (${c.diffs} V) supera ${vt}, quindi il canale c'è ovunque, solo più sottile verso il drain. Il transistor si comporta come una resistenza comandata da ${gs}.`
            : `${ds} = ${c.VDSs} V is less than V<sub>ov</sub>: even at the drain end the gate-to-channel difference (${c.diffs} V) exceeds ${vt}, so the channel exists everywhere, just thinner towards the drain. The transistor behaves like a resistor controlled by ${gs}.`);
        else
          p.push(it
            ? `${ds} = ${c.VDSs} V ≥ V<sub>ov</sub> = ${c.Vovs} V: vicino al drain la differenza gate-canale scende a ${vt} e il canale sparisce (<b>pinch-off</b>). ${PM ? 'Le lacune arrivate lì' : 'Gli elettroni arrivati lì'} attraversano la regione svuotata spinti dal campo del drain. Aumentare ancora ${ds} cambia poco la corrente: dipende quasi solo da ${gs}.`
            : `${ds} = ${c.VDSs} V ≥ V<sub>ov</sub> = ${c.Vovs} V: near the drain the gate-to-channel difference drops to ${vt} and the channel vanishes (<b>pinch-off</b>). The ${PM ? 'holes' : 'electrons'} that reach that point cross the depletion region, pushed by the drain field. Raising ${ds} further barely changes the current: it depends almost only on ${gs}.`);
      }
      return p;
    },

    formula(reg: string, beta: string, I: string) {
      const head = `${vt} = ${vt0} + γ(√(2φ<sub>F</sub> + ${bs}) − √(2φ<sub>F</sub>))<br>β = ${PM ? 'μ<sub>p</sub>' : 'μ<sub>n</sub>'}C<sub>ox</sub>·W/L = ${beta} µA/V²<br>`;
      const body =
        reg === 'off'
          ? `${gs} &lt; ${vt}: ${ID} ≈ ${it ? 'corrente di sottosoglia, esponenziale in' : 'subthreshold current, exponential in'} ${gs}`
          : reg === 'lin'
            ? `${it ? 'Lineare' : 'Linear'}: ${ID} = β[(${gs} − ${vt})${ds} − ${ds}²/2](1 + λ${ds})`
            : `${it ? 'Saturazione' : 'Saturation'}: ${ID} = ½β(${gs} − ${vt})²(1 + λ${ds})`;
      return head + body + `<br>= <b>${I}</b>`;
    },

    derived: (it
      ? ['C<sub>ox</sub> = ε<sub>ox</sub>/t<sub>ox</sub>', `k′ = ${PM ? 'μ<sub>p</sub>' : 'μ<sub>n</sub>'}C<sub>ox</sub>`, 'β = k′·W/L', 'γ body', '2φ<sub>F</sub>', 'V<sub>FB</sub>', 'svuotamento sotto il gate', 'svuotamento giunzione drain']
      : ['C<sub>ox</sub> = ε<sub>ox</sub>/t<sub>ox</sub>', `k′ = ${PM ? 'μ<sub>p</sub>' : 'μ<sub>n</sub>'}C<sub>ox</sub>`, 'β = k′·W/L', 'γ body', '2φ<sub>F</sub>', 'V<sub>FB</sub>', 'depletion under the gate', 'drain junction depletion']),

    fields(c: { eoxDown: boolean; Eox: string; Es: string; reg: string; hasI: boolean; lat?: string; latPinch?: string; latSat?: string; Ej: string; Ejs: string }) {
      const r: [string, string, string][] = [];
      const down = it ? 'verso il basso, dal gate al substrato' : 'downwards, from gate to substrate';
      const upw = it ? "verso l'alto, dal substrato al gate" : 'upwards, from substrate to gate';
      r.push([it ? "Nell'ossido" : 'In the oxide', c.Eox, PM ? (c.eoxDown ? upw : it ? 'verso il basso' : 'downwards') : c.eoxDown ? down : upw]);
      r.push([
        it ? 'Nel silicio sotto il gate (regione svuotata, in superficie)' : 'In the silicon under the gate (depletion region, at the surface)', c.Es,
        PM ? (it ? "verso l'alto" : 'upwards') : it ? 'verso il basso, cala fino a zero sul bordo della regione svuotata' : 'downwards, falling to zero at the edge of the depletion region',
      ]);
      const d2s = it ? 'dal drain verso il source' : 'from drain towards source';
      const s2d = it ? 'dal source verso il drain' : 'from source towards drain';
      if (c.hasI) {
        if (c.reg === 'lin') r.push([it ? 'Lungo il canale (medio)' : 'Along the channel (average)', c.lat!, PM ? s2d : d2s]);
        else {
          r.push([it ? 'Lungo il canale fino al pinch-off' : 'Along the channel up to pinch-off', c.latPinch!, PM ? s2d : d2s]);
          r.push([it ? 'Nel tratto strozzato vicino al drain' : 'In the pinched-off stretch near the drain', c.latSat!, it ? `molto più forte: spinge ${car} attraverso la regione svuotata` : `much stronger: it pushes the ${PM ? 'holes' : 'electrons'} across the depletion region`]);
        }
      }
      r.push([it ? 'Giunzione drain–substrato (massimo)' : 'Drain–substrate junction (peak)', c.Ej, PM ? (it ? 'dal substrato n verso il drain p+' : 'from the n substrate towards the p+ drain') : it ? 'dal drain n+ verso il substrato p' : 'from the n+ drain towards the p substrate']);
      r.push([it ? 'Giunzione source–substrato (massimo)' : 'Source–substrate junction (peak)', c.Ejs, PM ? (it ? 'dal substrato n verso il source p+' : 'from the n substrate towards the p+ source') : it ? 'dal source n+ verso il substrato p' : 'from the n+ source towards the p substrate']);
      return r;
    },
    fieldsNote: it
      ? `Il campo va sempre dalle cariche positive alle negative. ${PM ? 'Le lacune si muovono nello stesso verso del campo.' : 'Gli elettroni, che sono negativi, si muovono nel verso opposto.'}`
      : `The field always points from positive to negative charges. ${PM ? 'Holes move in the same direction as the field.' : 'Electrons, being negative, move the opposite way.'}`,

    transient(c: { one: boolean; done: boolean; last: string; VDD: string; vt: string }) {
      if (!PM)
        return c.one
          ? it
            ? `Passa un 1: l'uscita sale ma ${c.done ? 'si ferma' : 'rallenta'} a <b>${c.last} V</b> invece di ${c.VDD} V. Salendo, S fa da source: V<sub>GS</sub> = V<sub>DD</sub> − V<sub>out</sub> si riduce fino a V<sub>T</sub>, che per effetto body è salita a ${c.vt} V.`
            : `Pass a 1: the output rises but ${c.done ? 'stops' : 'slows down'} at <b>${c.last} V</b> instead of ${c.VDD} V. As it rises, S acts as the source: V<sub>GS</sub> = V<sub>DD</sub> − V<sub>out</sub> shrinks down to V<sub>T</sub>, which the body effect has raised to ${c.vt} V.`
          : it
            ? `Passa uno 0: l'uscita scende ${c.done ? 'fino a' : 'verso'} <b>${c.last} V</b>. Il source è l'ingresso, fermo a 0 V: V<sub>GS</sub> resta ${c.VDD} V e il transistor non perde mai forza.`
            : `Pass a 0: the output falls ${c.done ? 'to' : 'towards'} <b>${c.last} V</b>. The source is the input, held at 0 V: V<sub>GS</sub> stays at ${c.VDD} V and the transistor never loses strength.`;
      return c.one
        ? it
          ? `Passa un 1: l'uscita sale ${c.done ? 'fino a' : 'verso'} <b>${c.last} V</b>. Nel PMOS il source è il terminale più alto, cioè l'ingresso fermo a ${c.VDD} V: V<sub>SG</sub> resta ${c.VDD} V e il transistor non perde mai forza.`
          : `Pass a 1: the output rises ${c.done ? 'to' : 'towards'} <b>${c.last} V</b>. In a PMOS the source is the higher terminal, i.e. the input held at ${c.VDD} V: V<sub>SG</sub> stays at ${c.VDD} V and the transistor never loses strength.`
        : it
          ? `Passa uno 0: l'uscita scende ma ${c.done ? 'si ferma' : 'rallenta'} a <b>${c.last} V</b> invece di 0 V. Scendendo, S (l'uscita) resta il terminale più alto e fa da source: V<sub>SG</sub> = V<sub>out</sub> − 0 si riduce fino a |V<sub>T</sub>|, che per effetto body è salita a ${c.vt} V.`
          : `Pass a 0: the output falls but ${c.done ? 'stops' : 'slows down'} at <b>${c.last} V</b> instead of 0 V. As it falls, S (the output) remains the higher terminal and acts as the source: V<sub>SG</sub> = V<sub>out</sub> − 0 shrinks down to |V<sub>T</sub>|, which the body effect has raised to ${c.vt} V.`;
    },
  };
}
export type MosfetStrings = ReturnType<typeof mosfetStrings>;
