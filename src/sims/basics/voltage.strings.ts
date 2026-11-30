import type { Lang } from '../../i18n';
import type { FrameStrings } from './frame';

export function voltageStrings(lang: Lang) {
  const it = lang === 'it';
  const frame: FrameStrings = {
    tabs: it ? ['Paesaggio della tensione (3D)', 'Schema'] : ['Voltage landscape (3D)', 'Schematic'],
    caps: it
      ? ["Ogni punto del circuito è disegnato all'altezza del suo potenziale: la massa (0 V) è il piano, la batteria solleva le cariche e le resistenze sono rampe in discesa. Le palline sono cariche positive (verso convenzionale). Trascina per ruotare, rotella o pizzico per lo zoom.",
        'Lo stesso circuito come schema. Accanto a ogni punto c\'è il suo potenziale rispetto alla massa; il voltmetro misura la differenza tra il puntale rosso e quello nero.']
      : ['Every point of the circuit is drawn at the height of its potential: ground (0 V) is the floor, the battery lifts the charges and the resistors are downhill ramps. The balls are positive charges (conventional direction). Drag to rotate, scroll or pinch to zoom.',
        'The same circuit as a schematic. Next to each point is its potential relative to ground; the voltmeter measures the difference between the red and the black probe.'],
    legend: it
      ? [['#3f6fe0', 'potenziale basso'], ['#e8503c', 'potenziale alto'], ['var(--acl)', 'puntale rosso'], ['var(--ink)', 'puntale nero']]
      : [['#3f6fe0', 'low potential'], ['#e8503c', 'high potential'], ['var(--acl)', 'red probe'], ['var(--ink)', 'black probe']],
    bigLabel: it ? 'Il voltmetro legge' : 'The voltmeter reads',
    c1: it ? ['Il potenziale lungo il circuito', 'Partendo dalla massa: la batteria fa salire, ogni resistenza fa scendere. Sui fili il potenziale non cambia (sono piatti). Alla fine del giro si torna sempre a 0 V: la somma delle salite è uguale alla somma delle discese.']
      : ['Potential around the circuit', 'Starting from ground: the battery goes up, each resistor goes down. On wires the potential does not change (they are flat). At the end of the loop you are always back at 0 V: the rises add up to the drops.'],
    c2: it ? ['Partitore di tensione: come si divide la tensione', 'La tensione della batteria si divide tra R1 e R2 in proporzione ai loro valori. Spostando R2 si sceglie quanta tensione arriva nel punto C: è il partitore di tensione, usatissimo per adattare livelli e leggere sensori.']
      : ['Voltage divider: how the voltage splits', 'The battery voltage splits between R1 and R2 in proportion to their values. Moving R2 chooses how much voltage reaches point C: it is the voltage divider, used everywhere to adapt levels and read sensors.'],
    paramsTitle: it ? 'Altri parametri' : 'Other parameters',
  };
  return {
    frame,
    sl: {
      V: ['V<sub>bat</sub>', it ? 'tensione della batteria' : 'battery voltage'],
      R1: ['R<sub>1</sub>', it ? 'prima resistenza' : 'first resistor'],
      R2: ['R<sub>2</sub>', it ? 'seconda resistenza' : 'second resistor'],
      sp: [it ? 'velocità' : 'speed', it ? 'velocità delle palline (solo visiva)' : 'ball speed (visual only)'],
    } as Record<string, [string, string]>,
    probes: it ? ['Puntale rosso', 'Puntale nero'] : ['Red probe', 'Black probe'],
    sw: (closed: boolean) => (it ? (closed ? 'Apri l\'interruttore' : 'Chiudi l\'interruttore') : closed ? 'Open the switch' : 'Close the switch'),
    presetsTitle: it ? 'Esempi' : 'Examples',
    presets: it ? ['Pila AA 1,5 V', 'USB 5 V', 'Da 5 V a 3,3 V', 'Batteria 9 V'] : ['AA cell 1.5 V', 'USB 5 V', '5 V to 3.3 V', '9 V battery'],
    kv: it ? ['corrente I', 'tensione su R1', 'tensione su R2', 'potenziale di C', 'potenza'] : ['current I', 'voltage across R1', 'voltage across R2', 'potential of C', 'power'],
    nodes: ['A', 'B', 'C', 'D'],
    nodeNames: it ? ['A (massa)', 'B', 'C', 'D'] : ['A (ground)', 'B', 'C', 'D'],
    lbl: it ? { gnd: 'massa 0 V', bat: 'batteria', sw: 'interruttore', open: 'aperto', closed: 'chiuso' } : { gnd: 'ground 0 V', bat: 'battery', sw: 'switch', open: 'open', closed: 'closed' },
    badge: it ? { closed: 'Circuito chiuso', open: 'Circuito aperto' } : { closed: 'Closed circuit', open: 'Open circuit' },
    axis: it ? ['posizione lungo il circuito', 'potenziale (V)', 'R<sub>2</sub>', 'tensione (V)'] : ['position along the circuit', 'potential (V)', 'R<sub>2</sub>', 'voltage (V)'],
    seg: it ? ['batteria', 'R1', 'R2', 'interr.'] : ['battery', 'R1', 'R2', 'switch'],
    series: it ? ['su R1', 'su R2 (punto C)'] : ['across R1', 'across R2 (point C)'],
    explain(c: { closed: boolean; red: string; black: string; read: string; V: string; I: string; v1: string; v2: string; same: boolean }): [string, ...string[]] {
      if (it) {
        const meas = c.same ? `I due puntali toccano lo stesso punto: il voltmetro legge 0 V. La tensione è sempre una <b>differenza</b> tra due punti, e un punto con sé stesso non ha differenza.` : `Il voltmetro misura il potenziale di ${c.red} meno quello di ${c.black}: <b>${c.read}</b>. La tensione è sempre una differenza tra due punti: come un dislivello, che ha senso solo tra due quote.`;
        return c.closed
          ? ['Circuito chiuso: le cariche scendono attraverso le resistenze', `La batteria tiene il punto B ${c.V} più in alto della massa. Ogni coulomb di carica che la attraversa riceve ${c.V.replace(' V', '')} joule di energia, e la spende scendendo le due "rampe": ${c.v1} su R1 e ${c.v2} su R2. Nel circuito scorre una corrente di ${c.I}.`, meas]
          : ['Circuito aperto: la tensione c\'è, la corrente no', `Con l'interruttore aperto le cariche non possono fare il giro: la corrente è zero. Senza corrente le resistenze non fanno cadere tensione (V = R·I = 0), quindi tutto il tratto da B fino all'interruttore resta a ${c.V}: le rampe diventano piatte.`, `Tutta la tensione della batteria si ritrova ai capi dell'interruttore aperto. ${meas}`];
      }
      const meas = c.same ? 'Both probes touch the same point: the voltmeter reads 0 V. Voltage is always a <b>difference</b> between two points, and a point has no difference with itself.' : `The voltmeter measures the potential of ${c.red} minus that of ${c.black}: <b>${c.read}</b>. Voltage is always a difference between two points: like a height difference, which only makes sense between two levels.`;
      return c.closed
        ? ['Closed circuit: the charges go down through the resistors', `The battery keeps point B ${c.V} above ground. Every coulomb of charge going through it receives ${c.V.replace(' V', '')} joules of energy, and spends it going down the two "ramps": ${c.v1} across R1 and ${c.v2} across R2. A current of ${c.I} flows in the circuit.`, meas]
        : ['Open circuit: the voltage is there, the current is not', `With the switch open the charges cannot go round: the current is zero. Without current the resistors drop no voltage (V = R·I = 0), so the whole stretch from B up to the switch stays at ${c.V}: the ramps become flat.`, `The whole battery voltage ends up across the open switch. ${meas}`];
    },
  };
}
