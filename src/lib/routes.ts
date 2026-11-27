import { getCollection, type CollectionEntry } from 'astro:content';
import { LANGS, type Lang } from '../i18n';
import { sections, sectionByKey } from '../config/sections';

export type Doc = CollectionEntry<'docs'>;

/** Aggiunge il percorso base del sito (utile se è pubblicato in una sottocartella). */
export function withBase(path: string) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return base + (path.startsWith('/') ? path : '/' + path);
}

/** Lingua, sezione e chiave ricavate dal percorso del file: it/components/nmos.mdx */
export function docParts(d: Doc) {
  const [lang, section, ...rest] = d.id.split('/');
  return { lang: lang as Lang, section, key: rest.join('/').replace(/\.(md|mdx)$/, '') };
}

export const homeUrl = (lang: Lang) => withBase(`/${lang}/`);
export const sectionUrl = (lang: Lang, key: string) => withBase(`/${lang}/${sectionByKey(key)!.slug[lang]}/`);
export const docUrl = (d: Doc) => {
  const p = docParts(d);
  return withBase(`/${p.lang}/${sectionByKey(p.section)!.slug[p.lang]}/${d.data.segment}/`);
};
export const searchUrl = (lang: Lang) => withBase(lang === 'it' ? '/it/cerca/' : '/en/search/');

export async function allDocs() {
  return (await getCollection('docs', (d) => !d.data.draft)).sort((a, b) => a.data.order - b.data.order);
}
export async function sectionDocs(lang: Lang, key: string) {
  return (await allDocs()).filter((d) => { const p = docParts(d); return p.lang === lang && p.section === key; });
}
/** Indirizzo della stessa pagina nell'altra lingua (se esiste la traduzione). */
export async function translations(d: Doc) {
  const p = docParts(d), out: Partial<Record<Lang, string>> = {};
  for (const l of LANGS) {
    const t = (await allDocs()).find((x) => { const q = docParts(x); return q.lang === l && q.section === p.section && q.key === p.key; });
    out[l] = t ? docUrl(t) : sectionUrl(l, p.section);
  }
  return out as Record<Lang, string>;
}
export { sections };
