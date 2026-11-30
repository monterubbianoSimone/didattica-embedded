import type { Lang } from '../i18n';

/**
 * Sezioni del sito. Per aggiungerne una:
 * 1. aggiungi un oggetto qui sotto (key, slug e testi nelle due lingue)
 * 2. crea le cartelle src/content/docs/it/<key>/ e src/content/docs/en/<key>/ con le pagine
 */
export interface Section {
  key: string;
  slug: Record<Lang, string>;
  title: Record<Lang, string>;
  description: Record<Lang, string>;
}

export const sections: Section[] = [
  {
    key: 'basics',
    slug: { it: 'fondamenti', en: 'basics' },
    title: { it: 'Fondamenti', en: 'Basics' },
    description: {
      it: "Le grandezze di base dell'elettrotecnica: tensione, corrente, resistenza e condensatori, con modelli 3D da esplorare.",
      en: 'The basic quantities of electrical engineering: voltage, current, resistance and capacitors, with 3D models to explore.',
    },
  },
  {
    key: 'components',
    slug: { it: 'componenti', en: 'components' },
    title: { it: 'Componenti', en: 'Components' },
    description: {
      it: 'I mattoni fisici dei sistemi embedded: semiconduttori, giunzioni, transistor MOS e come si comportano dentro.',
      en: 'The physical building blocks of embedded systems: semiconductors, junctions, MOS transistors and how they behave inside.',
    },
  },
];

export const sectionByKey = (key: string) => sections.find((s) => s.key === key);
