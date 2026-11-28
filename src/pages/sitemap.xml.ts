import type { APIRoute } from 'astro';
import { LANGS } from '../i18n';
import { allDocs, docUrl, homeUrl, sections, sectionUrl } from '../lib/routes';

export const GET: APIRoute = async ({ site }) => {
  const paths = [
    ...LANGS.map(homeUrl),
    ...LANGS.flatMap((lang) => sections.map((section) => sectionUrl(lang, section.key))),
    ...(await allDocs()).map(docUrl),
  ];
  const entries = paths.map((path) => {
    const url = new URL(path, site).href.replaceAll('&', '&amp;');
    return `  <url><loc>${url}</loc></url>`;
  });
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
