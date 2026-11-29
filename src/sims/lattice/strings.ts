import type { Lang } from '../../i18n';

/** Testi del simulatore del reticolo (zona n, zona p, semiconduttore intrinseco). */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function latticeStrings(lang: Lang) {
  const it = lang === 'it';
  return {
    tabs: it ? ['Reticolo 3D', 'Reticolo piano'] : ['3D lattice', 'Flat lattice'],
    center: it ? 'Centra' : 'Center',
    pause: (p: boolean) => (it ? (p ? 'Riprendi' : 'Pausa') : p ? 'Resume' : 'Pause'),
    caps: {
      '3d': it
        ? 'Il vero reticolo del silicio (struttura del diamante): ogni atomo è legato a 4 vicini, ogni legame contiene 2 elettroni. Trascina per ruotare, rotella o pizzico per lo zoom.'
        : 'The real silicon lattice (diamond structure): every atom is bonded to 4 neighbours, every bond holds 2 electrons. Drag to rotate, scroll or pinch to zoom.',
      '2d': it
        ? 'Lo stesso cristallo disegnato come nei libri: ogni atomo con i suoi 4 legami nel piano. Il campo elettrico applicato punta verso destra.'
        : 'The same crystal drawn the textbook way: every atom with its 4 bonds in the plane. The applied electric field points to the right.',
    },
    noGL: it ? 'Il tuo browser non mostra il 3D (WebGL non disponibile): usa il reticolo piano.' : 'Your browser cannot show 3D (WebGL unavailable): use the flat lattice.',
    legend: [
      ['var(--host)', it ? 'atomo del cristallo' : 'crystal atom', 1],
      ['var(--don)', it ? 'drogante donatore (5 elettroni)' : 'donor dopant (5 electrons)', 1],
      ['var(--acc2)', it ? 'drogante accettore (3 elettroni)' : 'acceptor dopant (3 electrons)', 1],
      ['var(--e)', it ? 'elettrone di legame' : 'bond electron', 1],
      ['var(--e)', it ? 'elettrone libero (grande)' : 'free electron (large)', 1, '#6a4b00'],
      ['#fff', it ? 'lacuna (legame a cui manca un elettrone)' : 'hole (bond missing an electron)', 1, '#b03a48'],
    ] as [string, string, number?, string?][],
    countNote: it
      ? 'Droganti e cariche sono molto più fitti che nella realtà, e il loro numero segue una scala logaritmica: servono a mostrare cosa succede, non quanti sono.'
      : 'Dopants and charges are far denser than in reality, and their number follows a log scale: they show what happens, not how many there are.',
    materialTitle: it ? 'Materiale' : 'Material',
    typeTitle: it ? 'Tipo di drogaggio' : 'Doping type',
    types: it ? ['Intrinseco', 'Tipo n', 'Tipo p'] : ['Intrinsic', 'n-type', 'p-type'],
    dopantTitle: it ? 'Drogante' : 'Dopant',
    elements: it
      ? { P: 'il fosforo', As: "l'arsenico", Sb: "l'antimonio", B: 'il boro', Al: "l'alluminio", Ga: 'il gallio' }
      : { P: 'phosphorus', As: 'arsenic', Sb: 'antimony', B: 'boron', Al: 'aluminium', Ga: 'gallium' } as Record<string, string>,
    params: {
      N: ['N', it ? 'concentrazione del drogante' : 'dopant concentration'],
      T: ['T', it ? 'temperatura' : 'temperature'],
      E: ['E', it ? 'campo elettrico applicato' : 'applied electric field'],
    } as Record<string, [string, string]>,
    presetsTitle: it ? 'Situazioni tipiche' : 'Typical situations',
    presets: it ? ['Silicio puro', 'Tipo n, 300 K', 'Tipo p, 300 K', 'Freddo: 40 K', 'Caldo: 650 K'] : ['Pure silicon', 'n-type, 300 K', 'p-type, 300 K', 'Cold: 40 K', 'Hot: 650 K'],
    bigLabel: (maj: string) => (it ? `Portatori maggioritari: ${maj}` : `Majority carriers: ${maj}`),
    electrons: it ? 'elettroni' : 'electrons',
    holes: it ? 'lacune' : 'holes',
    kv: it
      ? ['n (elettroni liberi)', 'p (lacune)', 'droganti ionizzati', 'n<sub>i</sub> intrinseca', 'E<sub>F</sub> − E<sub>i</sub>', 'resistività ρ']
      : ['n (free electrons)', 'p (holes)', 'ionised dopants', 'intrinsic n<sub>i</sub>', 'E<sub>F</sub> − E<sub>i</sub>', 'resistivity ρ'],
    regimes: it
      ? { int: 'Intrinseco', frz: 'Congelamento', ext: 'Estrinseco', hot: 'Intrinseco (alta T)' }
      : { int: 'Intrinsic', frz: 'Freeze-out', ext: 'Extrinsic', hot: 'Intrinsic (high T)' } as Record<string, string>,
    bandTitle: it ? 'Bande di energia' : 'Energy bands',
    bandCap: it
      ? "Gli elettroni liberi stanno nella banda di conduzione (in alto), le lacune nella banda di valenza (in basso). Il livello di Fermi E<sub>F</sub> si sposta verso la banda dei portatori maggioritari."
      : 'Free electrons live in the conduction band (top), holes in the valence band (bottom). The Fermi level E<sub>F</sub> moves towards the band of the majority carriers.',
    band: it
      ? { cb: 'banda di conduzione', vb: 'banda di valenza', gap: 'banda proibita', don: 'livello del donatore', acc: "livello dell'accettore" }
      : { cb: 'conduction band', vb: 'valence band', gap: 'band gap', don: 'donor level', acc: 'acceptor level' },
    ntTitle: it ? 'Portatori in funzione della temperatura' : 'Carriers versus temperature',
    ntCap: it
      ? 'A bassa temperatura gli elettroni restano legati ai droganti (congelamento); a temperatura ambiente sono quasi tutti liberi (estrinseco); a temperatura alta prevalgono le coppie create dal calore (intrinseco).'
      : 'At low temperature electrons stay bound to the dopants (freeze-out); at room temperature almost all are free (extrinsic); at high temperature the pairs created by heat take over (intrinsic).',
    ntAxis: it ? ['temperatura (K)', 'concentrazione (cm⁻³)'] : ['temperature (K)', 'concentration (cm⁻³)'],
    ntSeries: it ? ['maggioritari', 'minoritari', 'n<sub>i</sub>'] : ['majority', 'minority', 'n<sub>i</sub>'],
    ntRegions: it ? ['congelamento', 'estrinseco', 'intrinseco'] : ['freeze-out', 'extrinsic', 'intrinsic'],
    eqTitle: it ? 'Equazioni usate' : 'Equations used',
    reset: it ? 'Ripristina valori predefiniti' : 'Restore defaults',

    explain(c: {
      type: number; reg: string; mat: string; el: string; Ed: string; kT: string; ion: string; n: string; p: string; ni: string; N: string; T: string; Eg: string; vn: string; vp: string; J: string; E: number;
    }): [string, ...string[]] {
      const out: string[] = [];
      let head = '';
      if (c.type === 0) {
        head = it ? 'Intrinseco: solo coppie create dal calore' : 'Intrinsic: only pairs created by heat';
        out.push(it
          ? `Nel ${c.mat} puro ogni elettrone sta in un legame. Per liberarne uno serve l'energia della banda proibita, E<sub>g</sub> = ${c.Eg} eV, molto più di kT = ${c.kT} eV: ci riescono pochissimi elettroni, per caso, quando l'agitazione termica gliene dà abbastanza.`
          : `In pure ${c.mat} every electron sits in a bond. Freeing one takes the band-gap energy, E<sub>g</sub> = ${c.Eg} eV, far more than kT = ${c.kT} eV: very few electrons manage it, by chance, when thermal agitation gives them enough.`);
        out.push(it
          ? `Ogni elettrone che si libera lascia un <b>buco</b> nel suo legame: le cariche nascono sempre a coppie, quindi n = p = n<sub>i</sub> = ${c.ni}. Nel disegno lo vedi: quando un elettrone salta fuori, il legame resta con un posto vuoto.`
          : `Every electron that breaks free leaves a <b>hole</b> in its bond: charges are always born in pairs, so n = p = n<sub>i</sub> = ${c.ni}. You can see it in the drawing: when an electron jumps out, the bond is left with an empty seat.`);
      } else if (c.type === 1) {
        head = it ? `Tipo n: ${c.el} regala il suo quinto elettrone` : `n-type: ${c.el} gives away its fifth electron`;
        out.push(it
          ? `${cap(c.el)} ha 5 elettroni esterni: 4 servono per i legami con i vicini, il quinto non ha posto e resta legato debolmente, con un'energia di soli ${c.Ed} eV. A ${c.T} K l'energia termica tipica è kT = ${c.kT} eV, quindi il ${c.ion}% dei donatori ha già perso quell'elettrone, che gira libero nel cristallo.`
          : `${cap(c.el)} has 5 outer electrons: 4 go into the bonds with its neighbours, the fifth has no place and stays weakly bound, by only ${c.Ed} eV. At ${c.T} K the typical thermal energy is kT = ${c.kT} eV, so ${c.ion}% of the donors have already lost that electron, which roams freely through the crystal.`);
        out.push(it
          ? `L'atomo che l'ha perso diventa uno <b>ione positivo fisso</b> (segno +): il materiale resta neutro, perché ogni elettrone libero ha il suo ione da qualche parte. Risultato: n = ${c.n} elettroni, contro sole p = ${c.p} lacune, perché n·p = n<sub>i</sub>² resta costante.`
          : `The atom that lost it becomes a <b>fixed positive ion</b> (+ sign): the material stays neutral, because every free electron has its ion somewhere. Result: n = ${c.n} electrons, against only p = ${c.p} holes, because n·p = n<sub>i</sub>² stays constant.`);
      } else {
        head = it ? `Tipo p: ${c.el} ha un elettrone in meno` : `p-type: ${c.el} is one electron short`;
        out.push(it
          ? `${cap(c.el)} ha solo 3 elettroni esterni: uno dei 4 legami resta con un posto vuoto, una <b>lacuna</b>. Basta un'energia di ${c.Ed} eV perché un elettrone di un legame vicino salti dentro a riempirla; a ${c.T} K (kT = ${c.kT} eV) è successo nel ${c.ion}% degli accettori.`
          : `${cap(c.el)} has only 3 outer electrons: one of its 4 bonds is left with an empty seat, a <b>hole</b>. An energy of just ${c.Ed} eV lets an electron from a neighbouring bond jump in to fill it; at ${c.T} K (kT = ${c.kT} eV) this has happened in ${c.ion}% of the acceptors.`);
        out.push(it
          ? `L'accettore diventa uno <b>ione negativo fisso</b> (segno −) e la lacuna si sposta nel legame da cui è partito l'elettrone. Da lì continua a muoversi: è sempre un elettrone vicino che salta nel posto vuoto, ma il posto vuoto viaggia come una carica positiva. p = ${c.p} lacune, n = ${c.n} elettroni.`
          : `The acceptor becomes a <b>fixed negative ion</b> (− sign) and the hole moves to the bond the electron came from. From there it keeps moving: it is always a nearby electron jumping into the empty seat, but the empty seat travels like a positive charge. p = ${c.p} holes, n = ${c.n} electrons.`);
      }
      if (c.reg === 'frz')
        out.push(it
          ? `<b>Congelamento:</b> a ${c.T} K il calore non basta nemmeno per l'energia di ionizzazione dei droganti: la maggior parte resta neutra e il materiale conduce poco.`
          : `<b>Freeze-out:</b> at ${c.T} K there is not even enough heat for the dopant ionisation energy: most dopants stay neutral and the material conducts poorly.`);
      if (c.reg === 'hot')
        out.push(it
          ? `<b>Alta temperatura:</b> le coppie create dal calore (n<sub>i</sub> = ${c.ni}) ormai sono tante quanto i droganti (${c.N}): il materiale si comporta come se fosse puro, ed è per questo che i circuiti in silicio smettono di funzionare oltre circa 150–200 °C.`
          : `<b>High temperature:</b> the heat-generated pairs (n<sub>i</sub> = ${c.ni}) are now as many as the dopants (${c.N}): the material behaves as if it were pure, which is why silicon circuits stop working above roughly 150–200 °C.`);
      if (c.E > 0)
        out.push(it
          ? `Con il campo applicato gli elettroni derivano verso sinistra a circa ${c.vn} e le lacune verso destra a circa ${c.vp}: le due correnti si sommano, J = ${c.J}.`
          : `With the applied field electrons drift to the left at about ${c.vn} and holes to the right at about ${c.vp}: the two currents add up, J = ${c.J}.`);
      return [head, ...out];
    },
  };
}
export type LatticeStrings = ReturnType<typeof latticeStrings>;
