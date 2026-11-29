import type { Lang } from '../../i18n';

/** Testi del simulatore "atomi, legami, cristallo". */
export function bondsStrings(lang: Lang) {
  const it = lang === 'it';
  return {
    tabs: it ? ['Atomo', 'Legame covalente', 'Cristallo e bande'] : ['Atom', 'Covalent bond', 'Crystal and bands'],
    center: it ? 'Centra' : 'Center',
    pause: (p: boolean) => (it ? (p ? 'Riprendi' : 'Pausa') : p ? 'Resume' : 'Pause'),
    caps: {
      atom: it
        ? 'Modello a gusci (di Bohr): il nucleo con protoni (rossi) e neutroni (grigi), gli elettroni sui gusci. In giallo gli elettroni di valenza, quelli che formano i legami. Trascina per ruotare.'
        : 'Shell (Bohr) model: the nucleus with protons (red) and neutrons (grey), electrons on their shells. Valence electrons, the ones that form bonds, are yellow. Drag to rotate.',
      bond: it
        ? 'Due atomi che si avvicinano. La nuvola azzurra è dove è probabile trovare gli elettroni condivisi: quando gli atomi sono alla distanza giusta si addensa tra i due nuclei e li tiene uniti.'
        : 'Two atoms coming together. The blue cloud is where the shared electrons are likely to be: at the right distance it concentrates between the two nuclei and holds them together.',
      crystal: it
        ? 'Il cristallo cresce atomo per atomo: ogni atomo di silicio usa i suoi 4 elettroni di valenza per 4 legami, disposti ai vertici di un tetraedro (angoli di 109,5°). Ogni legame è una coppia di elettroni.'
        : 'The crystal grows atom by atom: each silicon atom uses its 4 valence electrons for 4 bonds, pointing to the corners of a tetrahedron (109.5° angles). Each bond is a pair of electrons.',
    },
    noGL: it ? 'Il tuo browser non mostra il 3D (WebGL non disponibile): restano i grafici sotto.' : 'Your browser cannot show 3D (WebGL unavailable): the charts below still work.',
    elementTitle: it ? 'Elemento' : 'Element',
    pairTitle: it ? 'Coppia di atomi' : 'Pair of atoms',
    valOnly: (on: boolean) => (it ? (on ? 'Mostra tutti gli elettroni' : 'Solo elettroni di valenza') : on ? 'Show all electrons' : 'Valence electrons only'),
    params: {
      speed: ['', it ? 'velocità degli elettroni' : 'electron speed'],
      d: ['d', it ? 'distanza tra i nuclei' : 'distance between nuclei'],
      N: ['N', it ? 'numero di atomi nel cristallo' : 'atoms in the crystal'],
      r: ['a', it ? 'distanza tra gli atomi del cristallo' : 'spacing between crystal atoms'],
    } as Record<string, [string, string]>,
    presetsTitle: it ? 'Situazioni tipiche' : 'Typical situations',
    bondPresets: it ? ['Lontani', 'Distanza di legame', 'Troppo vicini'] : ['Far apart', 'Bond length', 'Too close'],
    crystalPresets: it ? ['Atomi isolati', 'Silicio reale', 'Compresso'] : ['Isolated atoms', 'Real silicon', 'Compressed'],
    names: (it
      ? { H: 'idrogeno', B: 'boro', C: 'carbonio', N: 'azoto', O: 'ossigeno', Na: 'sodio', Al: 'alluminio', Si: 'silicio', P: 'fosforo', Cl: 'cloro', Ga: 'gallio', Ge: 'germanio', As: 'arsenico', Sb: 'antimonio' }
      : { H: 'hydrogen', B: 'boron', C: 'carbon', N: 'nitrogen', O: 'oxygen', Na: 'sodium', Al: 'aluminium', Si: 'silicon', P: 'phosphorus', Cl: 'chlorine', Ga: 'gallium', Ge: 'germanium', As: 'arsenic', Sb: 'antimony' }) as Record<string, string>,
    kvAtom: it ? ['numero atomico Z', 'protoni | neutroni', 'gusci', 'elettroni di valenza'] : ['atomic number Z', 'protons | neutrons', 'shells', 'valence electrons'],
    kvBond: it ? ['distanza d', 'lunghezza di legame', 'energia di legame', 'energia ora'] : ['distance d', 'bond length', 'bond energy', 'energy now'],
    kvCrystal: it ? ['atomi N', 'legami', 'elettroni di valenza', 'banda proibita ora'] : ['atoms N', 'bonds', 'valence electrons', 'band gap now'],
    sepSP: it ? 'Distanza tra i livelli s e p' : 'Gap between s and p levels',
    big: { atom: it ? 'Elettroni di valenza' : 'Valence electrons', bond: it ? 'Energia rispetto agli atomi separati' : 'Energy relative to separate atoms', crystal: it ? 'Banda proibita' : 'Band gap' },
    role: (v: number) => {
      if (it) return v === 3 ? 'drogante di tipo p (accettore) nel silicio' : v === 4 ? 'forma 4 legami: semiconduttore' : v === 5 ? 'drogante di tipo n (donatore) nel silicio' : v === 1 ? 'cede volentieri il suo elettrone' : v === 7 ? 'prende volentieri un elettrone' : v === 6 ? 'gli mancano 2 elettroni per 8' : '';
      return v === 3 ? 'p-type dopant (acceptor) in silicon' : v === 4 ? 'forms 4 bonds: semiconductor' : v === 5 ? 'n-type dopant (donor) in silicon' : v === 1 ? 'readily gives away its electron' : v === 7 ? 'readily takes an electron' : v === 6 ? 'is 2 electrons short of 8' : '';
    },
    chartsAtom: it ? ['Struttura di Lewis', 'Livelli di energia dei gusci'] : ['Lewis structure', 'Shell energy levels'],
    chartsBond: it ? ['Energia in funzione della distanza', 'La coppia condivisa'] : ['Energy versus distance', 'The shared pair'],
    chartsCrystal: it ? ['Dai livelli degli atomi alle bande del cristallo', 'Livelli con N atomi'] : ['From atomic levels to crystal bands', 'Levels with N atoms'],
    capsAtom: it
      ? ['Il simbolo dell\'elemento con un punto per ogni elettrone di valenza: è tutto quello che serve per capire quanti legami può fare.', 'Ogni guscio è un livello di energia: più è lontano dal nucleo, più gli elettroni sono legati debolmente. Quelli dell\'ultimo guscio sono i più facili da condividere o strappare.']
      : ['The element symbol with one dot per valence electron: all you need to see how many bonds it can make.', 'Each shell is an energy level: the farther from the nucleus, the more weakly its electrons are bound. Those in the outer shell are the easiest to share or remove.'],
    capsBond: it
      ? ['Da lontano gli atomi non si "sentono". Avvicinandoli l\'energia scende, perché gli elettroni condivisi sono attratti da entrambi i nuclei. Troppo vicini, i nuclei si respingono e l\'energia risale. Il fondo della buca è il legame.', 'Ogni atomo mette un elettrone: la coppia condivisa sta tra i due nuclei e conta come "propria" per entrambi.']
      : ['Far apart, the atoms do not "feel" each other. Bringing them closer lowers the energy, because the shared electrons are attracted by both nuclei. Too close, the nuclei repel and the energy rises again. The bottom of the well is the bond.', 'Each atom contributes one electron: the shared pair sits between the two nuclei and counts as "its own" for both.'],
    capsCrystal: it
      ? ['Con atomi lontani ci sono solo i livelli dei singoli atomi (s e p). Avvicinandoli ogni livello si divide in tanti livelli vicinissimi, uno per atomo: diventano bande. Alla distanza reale del silicio (0,235 nm tra atomi vicini) restano due bande separate da 1,12 eV.', 'Con N atomi ogni banda contiene 4N posti per gli elettroni. Gli elettroni di valenza sono proprio 4N: riempiono esattamente la banda di valenza e lasciano vuota quella di conduzione.']
      : ['With the atoms far apart there are only the levels of the single atoms (s and p). Bringing them together, each level splits into many very close levels, one per atom: they become bands. At silicon\'s real spacing (0.235 nm between neighbours) two bands remain, separated by 1.12 eV.', 'With N atoms each band holds 4N places for electrons. There are exactly 4N valence electrons: they fill the valence band completely and leave the conduction band empty.'],
    axBond: it ? ['distanza tra i nuclei (nm)', 'energia (eV)'] : ['distance between nuclei (nm)', 'energy (eV)'],
    axCrystal: it ? ['distanza tra atomi vicini (nm)', 'energia (eV)'] : ['distance between neighbours (nm)', 'energy (eV)'],
    lab: it
      ? { r0: 'lunghezza di legame', De: 'energia di legame', rep: 'repulsione', att: 'attrazione', vb: 'banda di valenza', cb: 'banda di conduzione', gap: 'banda proibita', real: 'silicio reale', s: 'livello s', p: 'livello p', shared: 'coppia condivisa', states: 'posti' }
      : { r0: 'bond length', De: 'bond energy', rep: 'repulsion', att: 'attraction', vb: 'valence band', cb: 'conduction band', gap: 'band gap', real: 'real silicon', s: 's level', p: 'p level', shared: 'shared pair', states: 'places' },

    explainAtom(c: { name: string; sym: string; Z: number; shells: string; v: number; role: string }): [string, ...string[]] {
      return it
        ? [`${c.name.charAt(0).toUpperCase() + c.name.slice(1)}: ${c.v} ${c.v === 1 ? 'elettrone' : 'elettroni'} di valenza`, `${c.name.charAt(0).toUpperCase() + c.name.slice(1)} (${c.sym}) ha ${c.Z} protoni nel nucleo e ${c.Z} elettroni intorno, disposti sui gusci così: ${c.shells}. Il numero di protoni e di elettroni è uguale, quindi l'atomo è neutro.`, `Gli elettroni dei gusci interni sono legati forte e non partecipano a niente. Contano quelli dell'ultimo guscio, gli <b>elettroni di valenza</b>: sono ${c.v}${c.role ? `, quindi ${c.role}` : ''}.`]
        : [`${c.name.charAt(0).toUpperCase() + c.name.slice(1)}: ${c.v} valence electron${c.v === 1 ? '' : 's'}`, `${c.name.charAt(0).toUpperCase() + c.name.slice(1)} (${c.sym}) has ${c.Z} protons in its nucleus and ${c.Z} electrons around it, arranged in shells like this: ${c.shells}. Protons and electrons are equal in number, so the atom is neutral.`, `Inner-shell electrons are tightly bound and take part in nothing. What counts are those in the outer shell, the <b>valence electrons</b>: there are ${c.v}${c.role ? `, so it ${c.role}` : ''}.`];
    },
    explainBond(c: { pair: string; d: string; r0: string; De: string; E: string; zone: 'far' | 'bond' | 'near' }): [string, ...string[]] {
      const z = c.zone;
      if (it) return [
        z === 'far' ? 'Atomi lontani: ognuno per conto suo' : z === 'bond' ? 'Distanza di legame: l\'energia è al minimo' : 'Troppo vicini: i nuclei si respingono',
        z === 'far'
          ? `A ${c.d} i due atomi di ${c.pair} sono troppo lontani per influenzarsi: ogni elettrone resta intorno al proprio nucleo e l'energia è quella di due atomi separati.`
          : z === 'bond'
            ? `A ${c.d}, vicino alla lunghezza di legame di ${c.r0}, le nuvole dei due elettroni si sovrappongono e la coppia passa la maggior parte del tempo tra i due nuclei. Ognuno dei due nuclei attira la coppia: è questa attrazione condivisa che tiene uniti gli atomi.`
            : `A ${c.d} i due nuclei, entrambi positivi, sono così vicini che la loro repulsione supera l'attrazione degli elettroni condivisi: l'energia sale rapidamente e gli atomi tendono ad allontanarsi.`,
        `L'energia ora è ${c.E} rispetto agli atomi separati. Per rompere il legame serve l'<b>energia di legame</b>, ${c.De}: è il fondo della buca nel grafico.`,
      ];
      return [
        z === 'far' ? 'Far apart: each atom on its own' : z === 'bond' ? 'Bond length: the energy is at its minimum' : 'Too close: the nuclei repel',
        z === 'far'
          ? `At ${c.d} the two ${c.pair} atoms are too far apart to influence each other: each electron stays around its own nucleus and the energy is that of two separate atoms.`
          : z === 'bond'
            ? `At ${c.d}, close to the bond length of ${c.r0}, the two electron clouds overlap and the pair spends most of its time between the two nuclei. Each nucleus attracts the pair: this shared attraction is what holds the atoms together.`
            : `At ${c.d} the two nuclei, both positive, are so close that their repulsion beats the attraction of the shared electrons: the energy rises quickly and the atoms tend to move apart.`,
        `The energy is now ${c.E} relative to the separate atoms. Breaking the bond takes the <b>bond energy</b>, ${c.De}: the bottom of the well in the chart.`,
      ];
    },
    explainCrystal(c: { N: number; bonds: number; e: number; a: string; gap: string; zone: 'far' | 'mix' | 'real' | 'comp' }): [string, ...string[]] {
      const z = c.zone;
      if (it) return [
        z === 'far' ? 'Atomi isolati: livelli separati' : z === 'mix' ? 'I livelli si allargano e si mescolano' : z === 'real' ? 'Silicio reale: banda piena, banda vuota, gap in mezzo' : 'Cristallo compresso: il gap si allarga',
        `${c.N} atomi di silicio, uniti da ${c.bonds} legami. Ogni atomo porta 4 elettroni di valenza, ${c.e} in tutto, e ognuno di essi sta in un legame insieme a un elettrone del vicino.`,
        z === 'far'
          ? `A ${c.a} tra atomi vicini, gli atomi non si toccano: ogni elettrone resta sul livello del suo atomo, e tutti gli atomi hanno gli stessi livelli.`
          : z === 'mix'
            ? `A ${c.a} gli elettroni di atomi vicini cominciano a "sentirsi": ogni livello si divide in tanti livelli quanti sono gli atomi, vicinissimi tra loro. Sono le bande. Qui la banda proibita non c'è ancora: ${c.gap}.`
            : z === 'real'
              ? `A ${c.a}, la distanza reale nel silicio, le bande si sono riorganizzate in una <b>banda di valenza</b>, piena di elettroni (sono quelli dei legami), e una <b>banda di conduzione</b> vuota. In mezzo c'è la <b>banda proibita</b>, ${c.gap}: per condurre un elettrone deve saltarla, cioè uscire dal suo legame. È proprio quello che succede nella prossima pagina.`
              : `A ${c.a} gli atomi sono più vicini del normale: i legami sono più forti e la banda proibita si allarga a ${c.gap}. Per questo i materiali con atomi piccoli e legami corti, come il diamante, sono isolanti.`,
      ];
      return [
        z === 'far' ? 'Isolated atoms: separate levels' : z === 'mix' ? 'The levels broaden and mix' : z === 'real' ? 'Real silicon: full band, empty band, gap in between' : 'Compressed crystal: the gap widens',
        `${c.N} silicon atoms, joined by ${c.bonds} bonds. Each atom brings 4 valence electrons, ${c.e} in all, and each of them sits in a bond together with an electron from a neighbour.`,
        z === 'far'
          ? `At ${c.a} between neighbours the atoms do not touch: every electron stays on its own atom's level, and all atoms have the same levels.`
          : z === 'mix'
            ? `At ${c.a} electrons on neighbouring atoms begin to "feel" each other: each level splits into as many levels as there are atoms, very close together. These are the bands. There is no band gap here yet: ${c.gap}.`
            : z === 'real'
              ? `At ${c.a}, the real spacing in silicon, the bands have rearranged into a <b>valence band</b>, full of electrons (the bond electrons), and an empty <b>conduction band</b>. In between lies the <b>band gap</b>, ${c.gap}: to conduct, an electron has to jump it, that is, leave its bond. That is exactly what happens on the next page.`
              : `At ${c.a} the atoms are closer than normal: the bonds are stronger and the band gap widens to ${c.gap}. That is why materials with small atoms and short bonds, such as diamond, are insulators.`,
      ];
    },
  };
}
export type BondsStrings = ReturnType<typeof bondsStrings>;
