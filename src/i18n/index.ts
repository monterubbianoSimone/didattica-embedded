export const LANGS = ['it', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'it';
export const LANG_NAMES: Record<Lang, string> = { it: 'Italiano', en: 'English' };

/** Testi dell'interfaccia del sito (non dei contenuti). */
export const ui = {
  it: {
    siteName: 'Didattica Embedded',
    tagline: 'Come funzionano davvero i sistemi embedded, dal silicio al firmware.',
    homeIntro:
      'Spiegazioni passo per passo e simulazioni interattive: muovi i parametri e guarda cosa succede dentro i componenti.',
    sections: 'Sezioni',
    sectionsSoon: 'Altre sezioni sono in preparazione: microcontrollori, periferiche, firmware e altro arriveranno qui.',
    featured: 'Simulazioni interattive',
    open: 'Apri',
    pages: 'pagine',
    page: 'pagina',
    search: 'Cerca',
    searchTitle: 'Cerca nel sito',
    searchDev: 'La ricerca è disponibile nel sito costruito (npm run build, poi npm run preview).',
    prev: 'Precedente',
    next: 'Successiva',
    home: 'Home',
    onThisSection: 'In questa sezione',
    language: 'Lingua',
    theme: 'Tema',
    themeLight: 'Chiaro',
    themeDark: 'Scuro',
    themeAuto: 'Automatico',
    hasSim: 'Con simulazione',
    footer: 'Materiale didattico. Le simulazioni usano modelli semplificati: servono a capire, non a progettare.',
    notFound: 'Pagina non trovata',
    notFoundText: 'La pagina che cercavi non esiste o è stata spostata.',
    backHome: 'Torna alla home',
    skip: 'Vai al contenuto',
    menu: 'Menu',
  },
  en: {
    siteName: 'Didattica Embedded',
    tagline: 'How embedded systems really work, from silicon to firmware.',
    homeIntro:
      'Step-by-step explanations and interactive simulations: move the parameters and watch what happens inside the components.',
    sections: 'Sections',
    sectionsSoon: 'More sections are on the way: microcontrollers, peripherals, firmware and more will appear here.',
    featured: 'Interactive simulations',
    open: 'Open',
    pages: 'pages',
    page: 'page',
    search: 'Search',
    searchTitle: 'Search the site',
    searchDev: 'Search works on the built site (npm run build, then npm run preview).',
    prev: 'Previous',
    next: 'Next',
    home: 'Home',
    onThisSection: 'In this section',
    language: 'Language',
    theme: 'Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeAuto: 'Auto',
    hasSim: 'With simulation',
    footer: 'Learning material. Simulations use simplified models: they are for understanding, not for design.',
    notFound: 'Page not found',
    notFoundText: 'The page you were looking for does not exist or has moved.',
    backHome: 'Back to home',
    skip: 'Skip to content',
    menu: 'Menu',
  },
} as const;

export type UiKey = keyof (typeof ui)['it'];
export const t = (lang: Lang, key: UiKey) => ui[lang][key];
export const isLang = (s: string | undefined): s is Lang => !!s && (LANGS as readonly string[]).includes(s);
