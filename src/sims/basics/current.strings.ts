import type { Lang } from '../../i18n';
import type { FrameStrings } from './frame';

export function currentStrings(lang: Lang) {
  const it = lang === 'it';
  const frame: FrameStrings = {
    tabs: it ? ['Dentro il filo (3D)', 'Correnti in un circuito'] : ['Inside the wire (3D)', 'Currents in a circuit'],
    caps: it
      ? ["Un tratto di filo di metallo. I puntini gialli sono gli elettroni liberi: si agitano in tutte le direzioni velocissimi (qui molto rallentati), e in più scivolano piano tutti insieme verso sinistra. Quello scivolamento è la corrente. L'anello verde è una sezione del filo: conta gli elettroni che la attraversano.",
        'La corrente non si consuma: lo stesso valore entra ed esce da ogni componente in serie. Dove il filo si divide, la corrente si divide tra i rami (di più dove la resistenza è più piccola) e poi si ricompone. Lo spessore delle frecce è proporzionale alla corrente.']
      : ['A stretch of metal wire. The yellow dots are free electrons: they jiggle in every direction very fast (much slowed down here), and on top of that they all slide slowly to the left together. That sliding is the current. The green ring is a cross-section of the wire: it counts the electrons crossing it.',
        'Current is not used up: the same value goes in and out of every component in series. Where the wire splits, the current splits between the branches (more where the resistance is smaller) and then recombines. Arrow thickness is proportional to current.'],
    legend: it
      ? [['var(--e)', 'elettroni liberi'], ['var(--ok)', 'corrente (verso convenzionale)'], ['var(--warn)', 'moto degli elettroni']]
      : [['var(--e)', 'free electrons'], ['var(--ok)', 'current (conventional direction)'], ['var(--warn)', 'electron motion']],
    bigLabel: it ? 'Velocità di deriva degli elettroni' : 'Electron drift velocity',
    c1: it ? ['Velocità di deriva al variare della corrente', 'Più corrente vuol dire elettroni che scivolano più in fretta; un filo più grosso, a parità di corrente, ne ha di più e ognuno va più piano. Anche con correnti alte la deriva resta di frazioni di millimetro al secondo.']
      : ['Drift velocity versus current', 'More current means electrons sliding faster; a thicker wire, for the same current, has more of them and each goes slower. Even with high currents the drift stays at fractions of a millimetre per second.'],
    c2: it ? ['Tre velocità molto diverse (scala logaritmica)', 'Gli elettroni si agitano a migliaia di km al secondo, ma scivolano lungo il filo a frazioni di mm al secondo. Eppure la lampadina si accende subito: quello che viaggia veloce è il segnale, cioè la spinta del campo elettrico, che corre lungo il filo a una frazione della velocità della luce.']
      : ['Three very different speeds (logarithmic scale)', 'Electrons jiggle at thousands of km per second, but slide along the wire at fractions of a mm per second. Yet the lamp lights up at once: what travels fast is the signal, i.e. the push of the electric field, which runs along the wire at a fraction of the speed of light.'],
    paramsTitle: it ? 'Circuito con due rami' : 'Circuit with two branches',
  };
  return {
    frame,
    sl: {
      lI: ['I', it ? 'corrente nel filo' : 'current in the wire'],
      ld: ['d', it ? 'diametro del filo' : 'wire diameter'],
      lk: ['R<sub>1</sub>/R<sub>2</sub>', it ? 'rapporto tra le resistenze dei due rami' : 'ratio of the two branch resistances'],
    } as Record<string, [string, string]>,
    matTitle: it ? 'Metallo' : 'Metal',
    mats: it ? ['Rame', 'Alluminio', 'Argento', 'Oro'] : ['Copper', 'Aluminium', 'Silver', 'Gold'],
    presetsTitle: it ? 'Esempi' : 'Examples',
    presets: it ? ['LED (20 mA)', 'Cavo USB (2 A)', 'Presa di casa (16 A)', 'Pista di un circuito (0,5 A)'] : ['LED (20 mA)', 'USB cable (2 A)', 'Mains socket (16 A)', 'PCB trace (0.5 A)'],
    kv: it ? ['elettroni al secondo', 'densità di corrente J', 'tempo per fare 1 m', 'sezione', 'elettroni liberi per m³'] : ['electrons per second', 'current density J', 'time to travel 1 m', 'cross-section', 'free electrons per m³'],
    badge: it ? ['Densità bassa', 'Densità normale', 'Densità alta: il filo scalda'] : ['Low density', 'Normal density', 'High density: the wire heats up'],
    lbl: it ? { I: 'corrente I', e: 'elettroni', sec: 'sezione', cnt: 'passaggi netti', bat: 'batteria' } : { I: 'current I', e: 'electrons', sec: 'section', cnt: 'net crossings', bat: 'battery' },
    axis: it ? ['corrente I', 'deriva (mm/s)'] : ['current I', 'drift (mm/s)'],
    speeds: it ? ['deriva degli elettroni', 'agitazione degli elettroni', 'segnale nel cavo', 'luce nel vuoto'] : ['electron drift', 'electron jiggling', 'signal in a cable', 'light in vacuum'],
    dLbl: (d: string) => (it ? `diametro ${d}` : `diameter ${d}`),
    time: (s: number, fmt: (v: number, d?: number) => string) => {
      if (s < 60) return fmt(s, 1) + ' s';
      if (s < 3600) return fmt(s / 60, 1) + ' min';
      if (s < 86400 * 2) return fmt(s / 3600, 1) + (it ? ' ore' : ' h');
      return fmt(s / 86400, 1) + (it ? ' giorni' : ' days');
    },
    explain(c: { I: string; ne: string; vd: string; t1: string; J: string; Jlvl: number; mat: string; k: string; I1: string; I2: string }): [string, ...string[]] {
      const Jt = it
        ? ['È una densità bassa: il filo resta freddo.', 'È una densità normale per i cavi e le piste dei circuiti.', 'È una densità alta: il filo si scalda parecchio, ed è per questo che i cavi per correnti forti sono più grossi.'][c.Jlvl]
        : ['That is a low density: the wire stays cool.', 'That is a normal density for cables and PCB traces.', 'That is a high density: the wire heats up a lot, which is why cables for high currents are thicker.'][c.Jlvl];
      return it
        ? ['La corrente è carica che passa in un secondo', `Una corrente di ${c.I} vuol dire che ogni secondo attraversano una sezione del filo ${c.ne} elettroni: 1 ampere è 1 coulomb al secondo, e un coulomb è la carica di circa 6,24·10¹⁸ elettroni.`, `Nel ${c.mat.toLowerCase()} ci sono così tanti elettroni liberi che, per portare questa corrente, basta che scivolino a ${c.vd}: per fare un metro ci metterebbero ${c.t1}. La densità di corrente è ${c.J}. ${Jt}`, `Nel circuito con due rami (seconda vista) la corrente si divide: ${c.I1} nel ramo 1 e ${c.I2} nel ramo 2, e la somma torna sempre ${c.I}.`]
        : ['Current is charge passing in one second', `A current of ${c.I} means that every second ${c.ne} electrons cross a section of the wire: 1 ampere is 1 coulomb per second, and one coulomb is the charge of about 6.24·10¹⁸ electrons.`, `In ${c.mat.toLowerCase()} there are so many free electrons that, to carry this current, they only need to slide at ${c.vd}: to travel one metre they would take ${c.t1}. The current density is ${c.J}. ${Jt}`, `In the two-branch circuit (second view) the current splits: ${c.I1} in branch 1 and ${c.I2} in branch 2, and the sum is always ${c.I} again.`];
    },
  };
}
