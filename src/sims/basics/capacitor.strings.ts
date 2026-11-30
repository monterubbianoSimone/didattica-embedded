import type { Lang } from '../../i18n';
import type { FrameStrings } from './frame';

export function capacitorStrings(lang: Lang) {
  const it = lang === 'it';
  const frame: FrameStrings = {
    tabs: it ? ['Il condensatore (3D)', 'Circuito RC'] : ['The capacitor (3D)', 'RC circuit'],
    caps: it
      ? ["Due armature di metallo affacciate, separate da un isolante (il dielettrico). Quando la batteria carica il condensatore, gli elettroni vengono tolti da un'armatura e portati sull'altra: una diventa positiva (rosso), l'altra negativa (blu). In mezzo nasce un campo elettrico (frecce verdi), e le molecole del dielettrico si orientano. Nei fili scorre corrente solo mentre la carica cambia.",
        "Il condensatore si carica attraverso la resistenza R quando il deviatore è sulla batteria, e si scarica sulla stessa resistenza quando il deviatore va verso massa. La corrente è forte all'inizio e cala man mano che la tensione del condensatore si avvicina a quella finale."]
      : ['Two metal plates facing each other, separated by an insulator (the dielectric). When the battery charges the capacitor, electrons are taken from one plate and moved to the other: one becomes positive (red), the other negative (blue). An electric field appears in between (green arrows), and the dielectric molecules line up. Current flows in the wires only while the charge is changing.',
        'The capacitor charges through resistor R when the switch is on the battery, and discharges through the same resistor when the switch goes to ground. The current is strong at first and drops as the capacitor voltage approaches its final value.'],
    legend: it
      ? [['var(--acl)', 'carica positiva'], ['var(--acc)', 'carica negativa'], ['var(--fld)', 'campo elettrico'], ['var(--e)', 'elettroni nei fili']]
      : [['var(--acl)', 'positive charge'], ['var(--acc)', 'negative charge'], ['var(--fld)', 'electric field'], ['var(--e)', 'electrons in the wires']],
    bigLabel: it ? 'Capacità C' : 'Capacitance C',
    c1: it ? ['Carica e scarica nel tempo', "La tensione sul condensatore (blu) segue una curva esponenziale: dopo un tempo τ = RC ha fatto il 63% del percorso, dopo 5τ è praticamente arrivata. La corrente (arancione, disegnata come R·I per averla in volt) è massima all'inizio e poi si spegne."]
      : ['Charging and discharging over time', 'The capacitor voltage (blue) follows an exponential curve: after a time τ = RC it has covered 63% of the way, after 5τ it has practically arrived. The current (orange, drawn as R·I to have it in volts) is largest at the start and then dies out.'],
    c2: it ? ['Quanta carica a parità di tensione', 'La carica immagazzinata è proporzionale alla tensione, Q = C·V. La pendenza della retta è la capacità: con la stessa geometria, un dielettrico con εr più alto fa entrare più carica.']
      : ['How much charge for the same voltage', 'The stored charge is proportional to the voltage, Q = C·V. The slope of the line is the capacitance: with the same geometry, a dielectric with higher εr lets in more charge.'],
    paramsTitle: it ? 'Circuito' : 'Circuit',
  };
  return {
    frame,
    sl: {
      lAc: ['A', it ? 'area delle armature' : 'plate area'],
      ld: ['d', it ? 'distanza tra le armature' : 'plate spacing'],
      V: ['V', it ? 'tensione della batteria' : 'battery voltage'],
      lR: ['R', it ? 'resistenza in serie' : 'series resistance'],
      sp: [it ? 'velocità' : 'speed', it ? 'durata dell\'animazione' : 'animation speed'],
    } as Record<string, [string, string]>,
    matTitle: it ? 'Dielettrico' : 'Dielectric',
    mats: it ? ['Aria', 'Carta', 'Mica', 'Ossido di tantalio', 'Ceramica'] : ['Air', 'Paper', 'Mica', 'Tantalum oxide', 'Ceramic'],
    charge: it ? 'Carica' : 'Charge',
    discharge: it ? 'Scarica' : 'Discharge',
    kv: it ? ['τ = R·C', 'tensione ora', 'corrente ora', 'carica Q', 'campo E', 'energia'] : ['τ = R·C', 'voltage now', 'current now', 'charge Q', 'field E', 'energy'],
    badge: it ? { ch: 'In carica', dis: 'In scarica', full: 'Carico', empty: 'Scarico' } : { ch: 'Charging', dis: 'Discharging', full: 'Charged', empty: 'Discharged' },
    lbl: it ? { bat: 'batteria', R: 'R', gnd: 'massa', sw: 'deviatore', C: 'C' } : { bat: 'battery', R: 'R', gnd: 'ground', sw: 'switch', C: 'C' },
    axis: it ? ['t / τ', 'tensione (V)', 'tensione V (V)', 'carica Q'] : ['t / τ', 'voltage (V)', 'voltage V (V)', 'charge Q'],
    series: it ? ['V sul condensatore', 'R·I'] : ['V across the capacitor', 'R·I'],
    explain(c: { mode: string; C: string; tau: string; vc: string; V: string; I: string; Q: string; mat: string; er: string; E: string; U: string; pct: string }): [string, ...string[]] {
      const base = it
        ? `Con armature di quest'area e a questa distanza, e ${c.mat.toLowerCase()} in mezzo (ε<sub>r</sub> = ${c.er}), la capacità è ${c.C}: per ogni volt ai capi il condensatore tiene ${c.C.replace('F', 'C')} di carica. Armature più grandi e più vicine, o un dielettrico migliore, aumentano la capacità.`
        : `With plates of this area at this spacing, and ${c.mat.toLowerCase()} in between (ε<sub>r</sub> = ${c.er}), the capacitance is ${c.C}: for every volt across it the capacitor holds ${c.C.replace('F', 'C')} of charge. Bigger, closer plates, or a better dielectric, raise the capacitance.`;
      const T: Record<string, [string, ...string[]]> = it ? {
        ch: ['In carica: la corrente rallenta man mano', `Il condensatore è a ${c.vc} (${c.pct} della batteria) e assorbe ${c.I}. All'inizio la differenza tra batteria e condensatore è grande e la corrente è forte; man mano che il condensatore si riempie la differenza cala, e con lei la corrente. Il tempo caratteristico è τ = RC = ${c.tau}.`, base],
        dis: ['In scarica: il condensatore fa da batteria', `Il condensatore è a ${c.vc} e restituisce la carica attraverso la resistenza: ${c.I}, nel verso opposto a prima. Anche la scarica segue la stessa curva: dopo τ = ${c.tau} resta il 37% della tensione.`, base],
        full: ['Carico: nessuna corrente', `Il condensatore ha raggiunto ${c.vc}, la stessa tensione della batteria: non c'è più differenza che spinga le cariche, e la corrente è zero. Tiene ${c.Q} di carica e ${c.U} di energia, in un campo di ${c.E} tra le armature.`, base],
        empty: ['Scarico', `Il condensatore è a ${c.vc}: niente carica sulle armature e nessun campo in mezzo. Premi "Carica" per collegarlo alla batteria.`, base],
      } : {
        ch: ['Charging: the current slows down as it goes', `The capacitor is at ${c.vc} (${c.pct} of the battery) and draws ${c.I}. At first the difference between battery and capacitor is large and the current is strong; as the capacitor fills up the difference shrinks, and the current with it. The characteristic time is τ = RC = ${c.tau}.`, base],
        dis: ['Discharging: the capacitor acts as a battery', `The capacitor is at ${c.vc} and gives the charge back through the resistor: ${c.I}, in the opposite direction to before. Discharging follows the same curve: after τ = ${c.tau} 37% of the voltage is left.`, base],
        full: ['Charged: no current', `The capacitor has reached ${c.vc}, the same voltage as the battery: there is no longer any difference pushing the charges, and the current is zero. It holds ${c.Q} of charge and ${c.U} of energy, in a field of ${c.E} between the plates.`, base],
        empty: ['Discharged', `The capacitor is at ${c.vc}: no charge on the plates and no field in between. Press "Charge" to connect it to the battery.`, base],
      };
      return T[c.mode];
    },
  };
}
