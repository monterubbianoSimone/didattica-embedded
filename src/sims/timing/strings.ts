import type { Lang } from '../../i18n';

/** Testi del simulatore "dentro il flip-flop": setup, hold e metastabilità. */
export function timingStrings(lang: Lang) {
  const it = lang === 'it';
  return {
    tabs: it ? ['Dentro il flip-flop', 'Metastabilità', "Forme d'onda"] : ['Inside the flip-flop', 'Metastability', 'Waveforms'],
    center: it ? 'Centra' : 'Center',
    play: (on: boolean) => (it ? (on ? 'Pausa' : 'Riproduci') : on ? 'Pause' : 'Play'),
    caps: {
      ff: it
        ? "Flip-flop D master–slave fatto di porte di trasmissione e invertitori. Il colore dei fili è la tensione: blu = 0, arancione = 1 (V_DD), grigio = a metà strada. L'animazione è al rallentatore intorno al fronte di salita del clock. Trascina per ruotare, rotella o pizzico per lo zoom."
        : 'Master–slave D flip-flop built from transmission gates and inverters. Wire colour is voltage: blue = 0, orange = 1 (V_DD), grey = halfway. The animation runs in slow motion around the rising clock edge. Drag to rotate, scroll or pinch to zoom.',
      well: it
        ? "La tensione del nodo X del master vista come una pallina in un paesaggio di energia. Finché la porta d'ingresso conduce c'è una sola valle, dove la spinge il dato. Quando il clock stacca la porta si accende la retroazione: le valli diventano due (0 e 1) con una cresta in mezzo, e la pallina deve scendere da una parte o dall'altra. Le palline piccole sono altri tentativi con un po' di rumore sull'istante del dato."
        : 'The voltage of the master node X seen as a ball in an energy landscape. While the input gate conducts there is a single valley, where the data pushes it. When the clock cuts the gate off the feedback switches on: there are now two valleys (0 and 1) with a ridge between them, and the ball must roll down one side or the other. The small balls are other attempts with a little noise on the data timing.',
      wave: it
        ? "Clicca o trascina sul grafico per spostare l'istante in cui cambia D. La fascia arancione è la finestra di setup e hold: se D cambia lì dentro, il flip-flop rallenta, sbaglia o resta indeciso."
        : 'Click or drag on the chart to move the instant at which D changes. The orange band is the setup and hold window: if D changes inside it, the flip-flop slows down, gets it wrong or stays undecided.',
    },
    noGL: it ? "Il tuo browser non mostra il 3D (WebGL non disponibile): usa la vista Forme d'onda." : 'Your browser cannot show 3D (WebGL unavailable): use the Waveforms view.',
    legend: [
      ['var(--l0)', it ? 'livello 0' : 'level 0'], ['var(--lm)', it ? 'a metà (indeciso)' : 'halfway (undecided)'], ['var(--l1)', it ? 'livello 1' : 'level 1'],
      ['var(--ok)', it ? 'porta che conduce' : 'gate conducting'], ['var(--acl)', it ? 'porta isolata' : 'gate isolating'],
    ] as [string, string][],
    bigLabel: it ? 'Ritardo clock → uscita t<sub>CQ</sub>' : 'Clock-to-output delay t<sub>CQ</sub>',
    never: it ? 'non si decide' : 'never settles',
    td: ['t<sub>D</sub>', it ? 'quando cambia D (0 = fronte del clock)' : 'when D changes (0 = clock edge)'],
    tnow: ['t', it ? "istante dell'animazione" : 'animation instant'],
    dir: it ? ['D: 0 → 1', 'D: 1 → 0'] : ['D: 0 → 1', 'D: 1 → 0'],
    presetsTitle: it ? 'Situazioni tipiche' : 'Typical situations',
    presets: it ? ['Molto in anticipo', 'Al limite del setup', 'Dentro la finestra', 'Proprio al centro', 'Dopo il fronte'] : ['Well ahead', 'Right at setup', 'Inside the window', 'Dead centre', 'After the edge'],
    kv: it
      ? ['t<sub>su</sub> setup', 't<sub>h</sub> hold', 'finestra', 'V<sub>X</sub> allo stacco', 't<sub>res</sub> per decidere', 'catturato']
      : ['t<sub>su</sub> setup', 't<sub>h</sub> hold', 'window', 'V<sub>X</sub> at cut-off', 't<sub>res</sub> to decide', 'captured'],
    trials: it ? 'tentativi che catturano 1' : 'attempts capturing 1',
    states: (it
      ? { early: 'Setup rispettato', late: 'Hold rispettato', su: 'Violazione di setup', ho: 'Violazione di hold', meta: 'Metastabile' }
      : { early: 'Setup met', late: 'Hold met', su: 'Setup violation', ho: 'Hold violation', meta: 'Metastable' }) as Record<string, string>,
    params: {
      tauIn: ['τ<sub>in</sub>', it ? 'lentezza del nodo master (RC della porta)' : 'master node slowness (gate RC)'],
      tDin: ['t<sub>D,int</sub>', it ? 'ritardo interno del dato' : 'internal data delay'],
      tCk: ['t<sub>CK,int</sub>', it ? 'ritardo interno del clock' : 'internal clock delay'],
      tauR: ['τ', it ? 'costante di rigenerazione del latch' : 'latch regeneration time constant'],
      tSl: ['t<sub>slave</sub>', it ? "ritardo dello slave fino all'uscita" : 'slave-to-output delay'],
      jit: ['σ', it ? "rumore sull'istante del dato (jitter)" : 'noise on the data instant (jitter)'],
    } as Record<string, [string, string]>,
    paramsTitle: it ? 'Parametri del flip-flop' : 'Flip-flop parameters',
    reset: it ? 'Ripristina valori predefiniti' : 'Restore defaults',
    lbl: it
      ? { master: 'master', slave: 'slave', dbuf: 'ritardo dato', cbuf: 'ritardo clock', tg1: "porta d'ingresso", fb: 'retroazione', zero: '0', one: 'V_DD', ridge: 'cresta instabile' }
      : { master: 'master', slave: 'slave', dbuf: 'data delay', cbuf: 'clock delay', tg1: 'input gate', fb: 'feedback', zero: '0', one: 'V_DD', ridge: 'unstable ridge' },
    rows: it ? ['CLK', 'CLK interno', 'D', 'D interno', 'X (master)', 'Q'] : ['CLK', 'internal CLK', 'D', 'internal D', 'X (master)', 'Q'],
    axT: it ? 'tempo (ps), 0 = fronte del clock' : 'time (ps), 0 = clock edge',
    cqTitle: it ? 'Ritardo t<sub>CQ</sub> in funzione di quando cambia D' : 'Delay t<sub>CQ</sub> versus when D changes',
    cqCap: it
      ? 'Lontano dal fronte il ritardo è quello nominale. Avvicinandosi il nodo X non fa in tempo a raggiungere il nuovo valore, il latch parte da più vicino alla metà e ci mette di più a decidere: il ritardo esplode. In arancione dove viene catturato il nuovo dato, in blu dove resta il vecchio.'
      : 'Far from the edge the delay is the nominal one. Closer to it, node X does not have time to reach the new value, the latch starts closer to the middle and takes longer to decide: the delay blows up. Orange where the new data is captured, blue where the old one stays.',
    cqAx: it ? ['t<sub>D</sub> (ps)', 't<sub>CQ</sub> (ps)'] : ['t<sub>D</sub> (ps)', 't<sub>CQ</sub> (ps)'],
    mtTitle: it ? 'Sincronizzatori: tempo medio tra due guasti' : 'Synchronisers: mean time between failures',
    mtCap: it
      ? 'Un segnale asincrono (un pulsante, un altro clock) prima o poi cambia dentro la finestra. Ogni flip-flop in più dà al primo un periodo intero per decidere, e l\'MTBF cresce in modo esponenziale.'
      : 'An asynchronous signal (a button, another clock domain) will sooner or later change inside the window. Each extra flip-flop gives the first one a whole period to decide, and the MTBF grows exponentially.',
    mtAx: it ? ['frequenza del clock', 'MTBF'] : ['clock frequency', 'MTBF'],
    mtSeries: it ? ['1 flip-flop', '2 flip-flop', '3 flip-flop'] : ['1 flip-flop', '2 flip-flops', '3 flip-flops'],
    mtRef: it ? ['1 s', '1 giorno', '1 anno', '1000 anni', 'età dell\'universo'] : ['1 s', '1 day', '1 year', '1000 years', 'age of the universe'],
    fc: ['f<sub>clk</sub>', it ? 'frequenza del clock' : 'clock frequency'],
    fd: ['f<sub>dati</sub>', it ? "cambi al secondo dell'ingresso asincrono" : 'changes per second of the async input'],
    mtNow: it ? 'MTBF con 2 flip-flop' : 'MTBF with 2 flip-flops',
    eqTitle: it ? 'Equazioni usate' : 'Equations used',
    newOld: it ? ['nuovo', 'vecchio'] : ['new', 'old'],

    explain(st: string, c: { td: string; a: string; b: string; cap: string; v0: string; tres: string; tcq: string; tcq0: string; tsu: string; th: string; late: boolean }): [string, ...string[]] {
      const T: Record<string, string[]> = it ? {
        early: ['Il dato arriva in tempo', `D passa da ${c.a} a ${c.b} a ${c.td} ps, prima dell'inizio della finestra (−${c.tsu} ps). La porta d'ingresso del master conduce ancora: il nodo X ha tutto il tempo di caricarsi o scaricarsi fino al nuovo valore.`, `Quando il clock interno stacca la porta, X vale ${c.v0} V<sub>DD</sub>: è già praticamente sul livello giusto. La retroazione lo blocca lì e lo slave lo porta in uscita dopo il ritardo nominale t<sub>CQ</sub> = ${c.tcq0} ps.`],
        late: ['Il dato cambia dopo la finestra: resta il vecchio', `D cambia a ${c.td} ps, quando la porta d'ingresso del master si è già staccata (o quasi). Il nuovo valore non riesce più a entrare: il flip-flop conserva il vecchio dato ${c.a}, come deve.`, `È proprio questo il <b>tempo di hold</b>: dopo il fronte il dato deve restare fermo finché la porta non si è staccata del tutto. Il clock arriva alla porta con un ritardo interno, e per quel tempo il master "guarda" ancora l'ingresso.`],
        su: ['Violazione di setup: il nodo X non fa in tempo', `D cambia a ${c.td} ps, dentro la finestra. Quando la porta si stacca X vale ${c.v0} V<sub>DD</sub>: è a metà strada tra il vecchio e il nuovo valore.`, `Il latch del master parte da lì e amplifica la differenza dalla metà: viene catturato ${c.cap}${c.cap === c.b ? ' (il dato nuovo)' : ' (il dato vecchio)'}, ma ci mette ${c.tres} ps in più. L'uscita cambia dopo ${c.tcq} ps invece di ${c.tcq0}: il circuito che segue potrebbe leggerla troppo tardi.`],
        ho: ['Violazione di hold: il dato nuovo entra quando non dovrebbe', `D cambia a ${c.td} ps, dopo il fronte ma prima che il clock interno abbia staccato del tutto la porta d'ingresso. Per un attimo il nuovo valore passa e sposta il nodo X a ${c.v0} V<sub>DD</sub>.`, c.cap === c.b ? `Il nodo ha superato la metà: viene catturato il dato <b>nuovo</b> ${c.b} invece del vecchio ${c.a}. È un errore: il flip-flop doveva memorizzare il valore presente al fronte.` : `Il nodo non ha superato la metà e alla fine resta il vecchio ${c.a}, ma il latch ci mette ${c.tres} ps in più a ritornare al livello pieno.`],
        meta: ['Metastabilità: il latch resta in bilico', `D cambia a ${c.td} ps, quasi esattamente nel punto peggiore. Quando la porta si stacca X vale ${c.v0} V<sub>DD</sub>, praticamente la metà: la pallina è sulla cresta tra le due valli.`, `La retroazione amplifica la differenza dalla metà, ma se la differenza è minuscola ci vuole tantissimo: t<sub>res</sub> = ${c.tres} ps. Nel frattempo l'uscita sta a metà strada, e porte diverse che la leggono possono vedere valori diversi. Alla fine il latch cade da una parte (qui ${c.cap}), ma non si può sapere prima quale né quando.`],
      } : {
        early: ['The data arrives in time', `D goes from ${c.a} to ${c.b} at ${c.td} ps, before the window starts (−${c.tsu} ps). The master input gate still conducts: node X has plenty of time to charge or discharge to the new value.`, `When the internal clock cuts the gate off, X is at ${c.v0} V<sub>DD</sub>: practically at the right level already. The feedback locks it there and the slave brings it to the output after the nominal delay t<sub>CQ</sub> = ${c.tcq0} ps.`],
        late: ['The data changes after the window: the old one stays', `D changes at ${c.td} ps, when the master input gate has already cut off (or nearly). The new value can no longer get in: the flip-flop keeps the old data ${c.a}, as it should.`, `That is exactly the <b>hold time</b>: after the edge the data must stay put until the gate is fully cut off. The clock reaches the gate with an internal delay, and for that time the master still "looks" at the input.`],
        su: ['Setup violation: node X does not make it in time', `D changes at ${c.td} ps, inside the window. When the gate cuts off X is at ${c.v0} V<sub>DD</sub>: halfway between the old and the new value.`, `The master latch starts from there and amplifies the difference from the middle: ${c.cap} is captured${c.cap === c.b ? ' (the new data)' : ' (the old data)'}, but it takes ${c.tres} ps extra. The output changes after ${c.tcq} ps instead of ${c.tcq0}: the next circuit may read it too late.`],
        ho: ['Hold violation: the new data gets in when it should not', `D changes at ${c.td} ps, after the edge but before the internal clock has fully cut off the input gate. For a moment the new value passes and moves node X to ${c.v0} V<sub>DD</sub>.`, c.cap === c.b ? `The node crossed the middle: the <b>new</b> data ${c.b} is captured instead of the old ${c.a}. That is an error: the flip-flop had to store the value present at the edge.` : `The node did not cross the middle and the old ${c.a} stays in the end, but the latch takes ${c.tres} ps extra to get back to the full level.`],
        meta: ['Metastability: the latch is balanced on the edge', `D changes at ${c.td} ps, almost exactly at the worst point. When the gate cuts off X is at ${c.v0} V<sub>DD</sub>, practically the middle: the ball is on the ridge between the two valleys.`, `The feedback amplifies the difference from the middle, but if the difference is tiny it takes a very long time: t<sub>res</sub> = ${c.tres} ps. Meanwhile the output sits halfway, and different gates reading it may see different values. In the end the latch falls to one side (here ${c.cap}), but you cannot know in advance which one or when.`],
      };
      return T[st] as [string, ...string[]];
    },
  };
}
export type TimingStrings = ReturnType<typeof timingStrings>;

/** Testi del simulatore del percorso tra due flip-flop. */
export function pathStrings(lang: Lang) {
  const it = lang === 'it';
  return {
    tabs: it ? ['Il circuito', 'Diagramma temporale'] : ['The circuit', 'Timing diagram'],
    play: (on: boolean) => (it ? (on ? 'Pausa' : 'Riproduci') : on ? 'Pause' : 'Play'),
    caps: {
      c: it
        ? "Due flip-flop con della logica combinatoria in mezzo. Al fronte del clock FF1 lancia un nuovo dato; il dato attraversa la logica, per il percorso più corto e per quello più lungo, e FF2 lo deve catturare al fronte successivo. Il clock di FF2 arriva in ritardo di t_skew."
        : 'Two flip-flops with combinational logic between them. At the clock edge FF1 launches new data; the data travels through the logic, along the shortest and the longest path, and FF2 must capture it at the next edge. FF2\'s clock arrives t_skew late.',
      t: it
        ? "In alto i clock dei due flip-flop, sotto l'uscita di FF1 e l'ingresso di FF2. La zona tratteggiata è quando D2 sta ancora cambiando. Il dato deve essere fermo per tutta la fascia di setup e hold intorno a ogni fronte di FF2."
        : "At the top the clocks of the two flip-flops, below FF1's output and FF2's input. The hatched area is when D2 is still changing. The data must be stable for the whole setup and hold band around each FF2 edge.",
    },
    legend: [
      ['var(--l0)', it ? 'dato vecchio' : 'old data'], ['var(--l1)', it ? 'dato nuovo' : 'new data'], ['var(--warn)', it ? 'finestra di setup e hold' : 'setup and hold window'],
    ] as [string, string][],
    bigLabel: it ? 'Frequenza massima f<sub>max</sub>' : 'Maximum frequency f<sub>max</sub>',
    f: ['f<sub>clk</sub>', it ? 'frequenza del clock' : 'clock frequency'],
    presetsTitle: it ? 'Situazioni tipiche' : 'Typical situations',
    presets: it ? ['Tutto in regola', 'Clock troppo veloce', 'Percorso corto + skew', 'Skew che aiuta'] : ['All good', 'Clock too fast', 'Short path + skew', 'Helpful skew'],
    kv: it
      ? ['periodo T', 'margine di setup', 'margine di hold', 'logica max ammessa', 'logica min richiesta']
      : ['period T', 'setup slack', 'hold slack', 'max logic allowed', 'min logic required'],
    states: (it ? { ok: 'Tempi rispettati', su: 'Violazione di setup', ho: 'Violazione di hold', both: 'Setup e hold violati' } : { ok: 'Timing met', su: 'Setup violation', ho: 'Hold violation', both: 'Setup and hold violated' }) as Record<string, string>,
    params: {
      tcq: ['t<sub>CQ</sub>', it ? 'ritardo clock → uscita di FF1' : 'FF1 clock-to-output delay'],
      tlmax: ['t<sub>logica,max</sub>', it ? 'percorso più lungo nella logica' : 'longest logic path'],
      tlmin: ['t<sub>logica,min</sub>', it ? 'percorso più corto nella logica' : 'shortest logic path'],
      tsu: ['t<sub>su</sub>', it ? 'tempo di setup di FF2' : 'FF2 setup time'],
      th: ['t<sub>h</sub>', it ? 'tempo di hold di FF2' : 'FF2 hold time'],
      skew: ['t<sub>skew</sub>', it ? 'ritardo del clock di FF2 rispetto a FF1' : 'FF2 clock delay relative to FF1'],
    } as Record<string, [string, string]>,
    paramsTitle: it ? 'Parametri del percorso' : 'Path parameters',
    reset: it ? 'Ripristina valori predefiniti' : 'Restore defaults',
    lbl: it
      ? { clk: 'clock', logic: 'logica combinatoria', long: 'percorso lungo', short: 'percorso corto', skew: 'skew', ok: 'catturato bene', bad: 'errore' }
      : { clk: 'clock', logic: 'combinational logic', long: 'long path', short: 'short path', skew: 'skew', ok: 'captured correctly', bad: 'error' },
    rows: it ? ['CLK di FF1', 'CLK di FF2', 'Q1', 'D2'] : ['FF1 CLK', 'FF2 CLK', 'Q1', 'D2'],
    axT: it ? 'tempo (ns)' : 'time (ns)',
    slTitle: it ? 'Margini in funzione della frequenza' : 'Slack versus frequency',
    slCap: it
      ? 'Il margine di setup cala quando il clock accelera: oltre f<sub>max</sub> diventa negativo. Il margine di hold invece è una retta piatta: non dipende dalla frequenza, quindi un errore di hold non si corregge rallentando il clock.'
      : 'Setup slack shrinks as the clock speeds up: beyond f<sub>max</sub> it goes negative. Hold slack is a flat line instead: it does not depend on frequency, so a hold error cannot be fixed by slowing the clock down.',
    slAx: it ? ['f<sub>clk</sub> (MHz)', 'margine (ns)'] : ['f<sub>clk</sub> (MHz)', 'slack (ns)'],
    slSeries: it ? ['setup', 'hold'] : ['setup', 'hold'],
    buTitle: it ? 'Il bilancio dei tempi' : 'The timing budget',
    buCap: it
      ? 'Setup: il dato più lento (t<sub>CQ</sub> + logica max) più il setup deve stare dentro un periodo (più lo skew). Hold: il dato più veloce (t<sub>CQ</sub> + logica min) deve arrivare dopo che è finito l\'hold del fronte precedente (più lo skew).'
      : 'Setup: the slowest data (t<sub>CQ</sub> + max logic) plus setup must fit within one period (plus skew). Hold: the fastest data (t<sub>CQ</sub> + min logic) must arrive after the hold of the same edge has ended (plus skew).',
    buRows: it ? ['controllo di setup', 'controllo di hold'] : ['setup check', 'hold check'],
    buParts: it ? ['t<sub>CQ</sub>', 'logica', 't<sub>su</sub>', 'margine', 't<sub>h</sub> + skew', 'T + skew'] : ['t<sub>CQ</sub>', 'logic', 't<sub>su</sub>', 'slack', 't<sub>h</sub> + skew', 'T + skew'],
    eqTitle: it ? 'Equazioni usate' : 'Equations used',

    explain(st: string, c: { T: string; su: string; ho: string; fmax: string; arr: string; req: string; fast: string; hreq: string }): [string, ...string[]] {
      const T: Record<string, string[]> = it ? {
        ok: ['Tutto in regola', `Il dato più lento arriva a FF2 dopo ${c.arr} ns, e FF2 lo vuole fermo entro ${c.req} ns (il fronte successivo meno il setup): avanza un margine di setup di ${c.su} ns.`, `Il dato più veloce arriva dopo ${c.fast} ns, quando l'hold del fronte precedente (che finisce a ${c.hreq} ns) è già passato: margine di hold ${c.ho} ns. Si potrebbe salire fino a ${c.fmax}.`],
        su: ['Violazione di setup: il clock è troppo veloce per questa logica', `Il dato più lento arriva a FF2 dopo ${c.arr} ns, ma FF2 lo vuole fermo già a ${c.req} ns. Manca ${c.su.replace('−', '')} ns: al fronte FF2 cattura un valore che sta ancora cambiando, e può sbagliare o diventare metastabile.`, `Si risolve abbassando la frequenza (al massimo ${c.fmax}), accorciando la logica o spezzandola con un altro registro (pipeline).`],
        ho: ['Violazione di hold: il dato nuovo arriva troppo presto', `Il dato più veloce arriva a FF2 dopo appena ${c.fast} ns, ma FF2 sta ancora memorizzando il dato vecchio fino a ${c.hreq} ns (hold più skew). Il dato nuovo "scavalca" quello vecchio e FF2 cattura il valore sbagliato.`, `Rallentare il clock non serve: il controllo di hold riguarda lo stesso fronte, non il periodo. Si risolve aggiungendo ritardo nel percorso corto (buffer) o riducendo lo skew.`],
        both: ['Violati sia setup sia hold', `Il percorso lungo è troppo lento per il periodo (margine di setup ${c.su} ns) e quello corto è troppo veloce per l'hold (margine ${c.ho} ns). Servono due rimedi diversi: frequenza più bassa o logica più corta per il setup, ritardo sul percorso corto o meno skew per l'hold.`],
      } : {
        ok: ['All good', `The slowest data reaches FF2 after ${c.arr} ns, and FF2 wants it stable by ${c.req} ns (the next edge minus setup): there is ${c.su} ns of setup slack.`, `The fastest data arrives after ${c.fast} ns, when the hold of the same edge (ending at ${c.hreq} ns) is already over: hold slack ${c.ho} ns. You could go up to ${c.fmax}.`],
        su: ['Setup violation: the clock is too fast for this logic', `The slowest data reaches FF2 after ${c.arr} ns, but FF2 wants it stable already at ${c.req} ns. It is ${c.su.replace('−', '')} ns short: at the edge FF2 captures a value that is still changing, and may get it wrong or go metastable.`, `Fix it by lowering the frequency (at most ${c.fmax}), shortening the logic or splitting it with another register (pipelining).`],
        ho: ['Hold violation: the new data arrives too early', `The fastest data reaches FF2 after only ${c.fast} ns, but FF2 is still storing the old data until ${c.hreq} ns (hold plus skew). The new data "overtakes" the old one and FF2 captures the wrong value.`, `Slowing the clock does not help: the hold check concerns the same edge, not the period. Fix it by adding delay to the short path (buffers) or reducing the skew.`],
        both: ['Both setup and hold violated', `The long path is too slow for the period (setup slack ${c.su} ns) and the short one too fast for hold (slack ${c.ho} ns). Two different remedies are needed: lower frequency or shorter logic for setup, delay on the short path or less skew for hold.`],
      };
      return T[st] as [string, ...string[]];
    },
  };
}
export type PathStrings = ReturnType<typeof pathStrings>;

/** Testi dei disegni a fasi di setup e hold. */
export function stepsStrings(lang: Lang) {
  const it = lang === 'it';
  const P = (v: number) => Math.round(v * 100) + '%';
  return {
    lbl: it
      ? { dpin: 'piedino D', cpin: 'piedino CLK', inv: 'invertitore', gate: 'porta', on: 'conduce', off: 'staccata', cinv: 'invertitori del clock', x: 'nodo X', mid: 'metà', slave: 'verso lo slave', loop: 'anello che tiene X', loopOn: 'acceso: rinforza X', loopOff: 'spento', win: 'la porta guarda ancora D', edge: 'fronte del clock', vdd: 'di V_DD', rows: ['CLK piedino', 'CLK porta', 'D', 'X'] }
      : { dpin: 'D pin', cpin: 'CLK pin', inv: 'inverter', gate: 'gate', on: 'conducting', off: 'cut off', cinv: 'clock inverters', x: 'node X', mid: 'middle', slave: 'to the slave', loop: 'loop holding X', loopOn: 'on: reinforces X', loopOff: 'off', win: 'the gate still sees D', edge: 'clock edge', vdd: 'of V_DD', rows: ['CLK pin', 'CLK at gate', 'D', 'X'] },
    prev: it ? 'Fase precedente' : 'Previous step',
    next: it ? 'Fase successiva' : 'Next step',
    cases: {
      setup: it ? ['D cambia in anticipo', 'D cambia troppo tardi'] : ['D changes early', 'D changes too late'],
      hold: it ? ['D cambia abbastanza tardi', 'D cambia subito dopo il fronte'] : ['D changes late enough', 'D changes right after the edge'],
    },
    /** Fasi del disegno: nome, istante (ps) e didascalia. */
    steps(kind: 'setup' | 'hold', c: { td: number; arr: number; tck: number; v0: number; ok: boolean }) {
      const pct = P(c.v0);
      if (kind === 'setup') return it ? [
        { n: 'Prima', t: -240, c: "D vale 0. La porta conduce, quindi il nodo X è collegato all'ingresso ed è vuoto (0)." },
        { n: 'D cambia', t: c.td, c: "Al piedino D passa a 1. Il nodo X non lo sa ancora: il nuovo valore deve prima attraversare l'invertitore d'ingresso." },
        { n: 'Arriva alla porta', t: c.arr, c: "Il nuovo valore ha passato l'invertitore e arriva alla porta. Da qui comincia a riempire X: non di colpo, ma attraverso la resistenza della porta, come un condensatore in un circuito RC." },
        { n: 'Fronte al piedino', t: 0, c: c.arr > 0 ? 'Il fronte del clock arriva al piedino. D vale già 1, ma il nuovo valore non è ancora arrivato alla porta. Il clock deve attraversare i suoi invertitori: la porta conduce ancora per un attimo.' : 'Il fronte del clock arriva al piedino. Il clock deve ancora attraversare i suoi invertitori: la porta conduce ancora per un attimo, e X continua a riempirsi.' },
        { n: 'X si riempie', t: c.tck - 8, c: c.ok ? 'X si è riempito quasi del tutto: ha avuto tutto il tempo.' : "X si sta riempiendo, ma è partito tardi: è ancora sotto la metà." },
        { n: 'La porta si stacca', t: c.tck, c: `Il clock interno arriva alla porta e la stacca. X resta isolato con il livello che ha in questo istante, ${pct} di V_DD. Da qui in poi D non conta più.` },
        { n: 'Il latch decide', t: 230, c: c.ok ? "L'anello di invertitori spinge X dalla parte più vicina: era sopra la metà, quindi va a 1. Memorizzato 1, giusto." : "L'anello di invertitori spinge X dalla parte più vicina: era sotto la metà, quindi torna a 0. Memorizzato 0, sbagliato: D al fronte valeva già 1, ma X non aveva fatto in tempo a riempirsi." },
      ] : [
        { n: 'Before', t: -240, c: 'D is 0. The gate conducts, so node X is connected to the input and is empty (0).' },
        { n: 'D changes', t: c.td, c: 'At the pin D goes to 1. Node X does not know yet: the new value must first get through the input inverter.' },
        { n: 'Reaches the gate', t: c.arr, c: 'The new value has passed the inverter and reaches the gate. From here it starts filling X: not at once, but through the resistance of the gate, like a capacitor in an RC circuit.' },
        { n: 'Edge at the pin', t: 0, c: c.arr > 0 ? 'The clock edge reaches the pin. D is already 1, but the new value has not reached the gate yet. The clock has to get through its inverters: the gate conducts for a moment longer.' : 'The clock edge reaches the pin. The clock still has to get through its inverters: the gate conducts for a moment longer, and X keeps filling.' },
        { n: 'X fills up', t: c.tck - 8, c: c.ok ? 'X is almost completely full: it had plenty of time.' : 'X is filling, but it started late: it is still below the middle.' },
        { n: 'The gate cuts off', t: c.tck, c: `The internal clock reaches the gate and cuts it off. X is left isolated at whatever level it has right now, ${pct} of V_DD. From now on D no longer matters.` },
        { n: 'The latch decides', t: 230, c: c.ok ? 'The inverter loop pushes X towards the nearer side: it was above the middle, so it goes to 1. Stored 1, correct.' : 'The inverter loop pushes X towards the nearer side: it was below the middle, so it goes back to 0. Stored 0, wrong: D was already 1 at the edge, but X had not had time to fill.' },
      ];
      return it ? [
        { n: 'Prima del fronte', t: -70, c: "D vale 1 da tempo: il nodo X è pieno. È questo 1 che il flip-flop deve memorizzare al fronte. La porta conduce." },
        { n: 'Fronte al piedino', t: 0, c: 'Il fronte del clock arriva al piedino. Ma la porta è comandata dal clock interno, che deve prima attraversare due invertitori: per ora la porta conduce ancora.' },
        { n: 'D cambia', t: c.td, c: c.ok ? 'D passa a 0, ma ormai il clock interno ha già staccato la porta.' : 'D passa a 0 subito dopo il fronte. Il clock interno non è ancora arrivato alla porta, che conduce ancora.' },
        { n: 'Il nuovo D arriva alla porta', t: c.arr, c: c.ok ? 'Lo 0 arriva alla porta e la trova staccata: non riesce a entrare. X resta pieno.' : 'Lo 0 arriva alla porta, che conduce ancora: entra e comincia a svuotare X.' },
        { n: 'La porta si stacca', t: c.tck, c: c.ok ? `Il clock interno ha staccato la porta già prima che arrivasse lo 0. X è rimasto a ${pct} di V_DD.` : `Solo ora il clock interno stacca la porta. Ma nel frattempo lo 0 ha svuotato X fino a ${pct} di V_DD: sotto la metà.` },
        { n: 'Il latch decide', t: 280, c: c.ok ? "L'anello riporta X al livello pieno: memorizzato 1, giusto. Il dato era rimasto fermo abbastanza a lungo dopo il fronte." : "L'anello spinge X dalla parte più vicina, cioè verso 0: memorizzato 0, sbagliato. Al fronte D valeva 1, ma il valore nuovo è entrato dalla porta che conduceva ancora." },
      ] : [
        { n: 'Before the edge', t: -70, c: 'D has been 1 for a while: node X is full. That 1 is what the flip-flop must store at the edge. The gate conducts.' },
        { n: 'Edge at the pin', t: 0, c: 'The clock edge reaches the pin. But the gate is driven by the internal clock, which first has to get through two inverters: for now the gate still conducts.' },
        { n: 'D changes', t: c.td, c: c.ok ? 'D goes to 0, but by now the internal clock has already cut the gate off.' : 'D goes to 0 right after the edge. The internal clock has not reached the gate yet, which still conducts.' },
        { n: 'The new D reaches the gate', t: c.arr, c: c.ok ? 'The 0 reaches the gate and finds it cut off: it cannot get in. X stays full.' : 'The 0 reaches the gate and finds it still open: it gets in and starts draining X.' },
        { n: 'The gate cuts off', t: c.tck, c: c.ok ? `The internal clock cut the gate off before the 0 arrived. X stayed at ${pct} of V_DD.` : `Only now does the internal clock cut the gate off. Meanwhile the 0 has drained X down to ${pct} of V_DD: below the middle.` },
        { n: 'The latch decides', t: 280, c: c.ok ? 'The loop brings X back to the full level: stored 1, correct. The data stayed put long enough after the edge.' : 'The loop pushes X towards the nearer side, i.e. 0: stored 0, wrong. At the edge D was 1, but the new value got in through the gate that was still open.' },
      ];
    },
  };
}
