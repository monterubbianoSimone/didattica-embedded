import type { Lang } from '../../i18n';
import type { FrameStrings } from './frame';

export function resistanceStrings(lang: Lang) {
  const it = lang === 'it';
  const frame: FrameStrings = {
    tabs: it ? ['Dentro il conduttore (3D)', 'Nel circuito'] : ['Inside the conductor (3D)', 'In the circuit'],
    caps: it
      ? ["Un pezzo di conduttore. Le sfere grigie sono gli ioni del reticolo, che vibrano di più quando la temperatura sale; i puntini gialli sono gli elettroni liberi. La tensione li spinge verso il polo positivo, ma ogni urto con un ione li rimette in direzione casuale: più urti, più resistenza. L'allungamento del blocco e la sua sezione seguono le proporzioni del filo.",
        'Lo stesso conduttore in un circuito, con amperometro e voltmetro. Se il valore rientra nella serie standard E12, sul resistore compare il codice a colori che si usa sui componenti veri.']
      : ['A piece of conductor. The grey spheres are the lattice ions, which vibrate more as the temperature rises; the yellow dots are the free electrons. The voltage pushes them towards the positive terminal, but every collision with an ion sends them off in a random direction: more collisions, more resistance. The block length and cross-section follow the proportions of the wire.',
        'The same conductor in a circuit, with ammeter and voltmeter. If the value fits the standard E12 series, the resistor shows the colour code used on real components.'],
    legend: it
      ? [['var(--e)', 'elettroni liberi'], ['var(--host)', 'ioni del reticolo'], ['var(--ok)', 'corrente (verso convenzionale)']]
      : [['var(--e)', 'free electrons'], ['var(--host)', 'lattice ions'], ['var(--ok)', 'current (conventional direction)']],
    bigLabel: it ? 'Resistenza R' : 'Resistance R',
    c1: it ? ['Legge di Ohm: corrente in funzione della tensione', 'Per un conduttore a temperatura costante la corrente cresce in proporzione alla tensione: una retta, tanto più ripida quanto più piccola è la resistenza. Le rette tratteggiate sono per una resistenza doppia e per una dimezzata.']
      : ["Ohm's law: current versus voltage", 'For a conductor at constant temperature the current grows in proportion to the voltage: a straight line, steeper the smaller the resistance. The dashed lines are for double and half the resistance.'],
    c2: it ? ['Come cambia la resistenza con la temperatura', 'Nei metalli la resistenza cresce con la temperatura, perché gli ioni vibrano di più e gli urti aumentano. Il nichel-cromo cambia pochissimo (per questo si usa nei resistori di precisione e nelle resistenze riscaldanti); la grafite, che non è un metallo, addirittura cala un po\'.']
      : ['How resistance changes with temperature', 'In metals resistance grows with temperature, because the ions vibrate more and collisions increase. Nickel-chrome barely changes (which is why it is used in precision resistors and heating elements); graphite, which is not a metal, even drops a little.'],
    paramsTitle: it ? 'Temperatura' : 'Temperature',
  };
  return {
    frame,
    sl: {
      V: ['V', it ? 'tensione applicata' : 'applied voltage'],
      lL: ['L', it ? 'lunghezza del conduttore' : 'conductor length'],
      lA: ['A', it ? 'sezione del conduttore' : 'conductor cross-section'],
      T: ['T', it ? 'temperatura del conduttore' : 'conductor temperature'],
    } as Record<string, [string, string]>,
    matTitle: it ? 'Materiale' : 'Material',
    mats: it ? ['Rame', 'Alluminio', 'Ferro', 'Nichel-cromo', 'Grafite'] : ['Copper', 'Aluminium', 'Iron', 'Nickel-chrome', 'Graphite'],
    presetsTitle: it ? 'Esempi' : 'Examples',
    presets: it ? ['Filo di rame da 1 m', 'Resistenza riscaldante', 'Mina di matita', 'Pista sottile di un PCB'] : ['1 m copper wire', 'Heating element', 'Pencil lead', 'Thin PCB trace'],
    kv: it ? ['resistività ρ', 'corrente I', 'potenza dissipata', 'rapporto L/A'] : ['resistivity ρ', 'current I', 'dissipated power', 'ratio L/A'],
    badge: it ? ['Si scalda poco', 'Si scalda', 'Scotta'] : ['Barely warms up', 'Warms up', 'Gets hot'],
    lbl: it ? { plus: '+', minus: '−', code: 'codice colori', nocode: 'valore fuori dal codice colori', heat: 'calore' } : { plus: '+', minus: '−', code: 'colour code', nocode: 'value outside the colour code', heat: 'heat' },
    colors: it ? ['nero', 'marrone', 'rosso', 'arancio', 'giallo', 'verde', 'blu', 'viola', 'grigio', 'bianco', 'oro', 'argento'] : ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white', 'gold', 'silver'],
    axis: it ? ['tensione V (V)', 'corrente I', 'temperatura (°C)', 'R / R a 20 °C'] : ['voltage V (V)', 'current I', 'temperature (°C)', 'R / R at 20 °C'],
    half: it ? ['R/2', '2R'] : ['R/2', '2R'],
    explain(c: { R: string; mat: string; rho: string; L: string; A: string; I: string; P: string; V: string; T: string; lvl: number; metal: boolean }): [string, ...string[]] {
      const heat = it ? ['Dissipa poca potenza e resta quasi a temperatura ambiente.', 'Dissipa abbastanza potenza da scaldarsi: un resistore da ¼ W comincerebbe a soffrire.', 'Dissipa molta potenza: diventa caldo al tatto o rovente, come le resistenze dei fornelli e dei tostapane.'][c.lvl]
        : ['It dissipates little power and stays close to room temperature.', 'It dissipates enough power to warm up: a ¼ W resistor would start to struggle.', 'It dissipates a lot of power: it becomes hot to the touch or glowing, like the elements of stoves and toasters.'][c.lvl];
      return it
        ? ['Più lungo e più sottile vuol dire più resistenza', `Un conduttore di ${c.mat.toLowerCase()} lungo ${c.L} con una sezione di ${c.A} ha una resistenza di ${c.R}. Raddoppiando la lunghezza gli elettroni fanno il doppio degli urti e la resistenza raddoppia; raddoppiando la sezione ci sono il doppio delle strade affiancate e la resistenza si dimezza.`, `Con ${c.V} ai capi scorre una corrente di ${c.I} (legge di Ohm, I = V/R). L'energia che gli elettroni perdono negli urti diventa calore: ${c.P}. ${heat}`, c.metal ? `A ${c.T} la resistività del ${c.mat.toLowerCase()} è ${c.rho}. Scaldando il conduttore gli ioni vibrano di più, gli urti aumentano e la resistenza sale.` : `A ${c.T} la resistività della grafite è ${c.rho}, migliaia di volte più del rame. Non è un metallo: scaldandola si liberano un po' più di portatori di carica, e la resistenza cala leggermente.`]
        : ['Longer and thinner means more resistance', `A ${c.mat.toLowerCase()} conductor ${c.L} long with a ${c.A} cross-section has a resistance of ${c.R}. Doubling the length means the electrons make twice as many collisions and the resistance doubles; doubling the cross-section gives twice as many side-by-side paths and the resistance halves.`, `With ${c.V} across it a current of ${c.I} flows (Ohm's law, I = V/R). The energy the electrons lose in collisions turns into heat: ${c.P}. ${heat}`, c.metal ? `At ${c.T} the resistivity of ${c.mat.toLowerCase()} is ${c.rho}. Heating the conductor makes the ions vibrate more, collisions increase and the resistance rises.` : `At ${c.T} the resistivity of graphite is ${c.rho}, thousands of times that of copper. It is not a metal: heating it frees a few more charge carriers, and the resistance drops slightly.`];
    },
  };
}
