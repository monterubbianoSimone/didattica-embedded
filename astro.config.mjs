// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// SITE e BASE si possono impostare da variabili d'ambiente al momento della build
// (vedi README e .github/workflows/deploy.yml). Esempio per GitHub Pages:
//   SITE=https://nomeutente.github.io BASE=/didattica-embedded npm run build
export default defineConfig({
  site: process.env.SITE || 'https://didattica-embedded.example',
  base: process.env.BASE || '/',
  trailingSlash: 'always',
  integrations: [mdx()],
  markdown: {
    // Formule matematiche scritte con $...$ e $$...$$, impaginate con KaTeX durante la build
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
  },
});
