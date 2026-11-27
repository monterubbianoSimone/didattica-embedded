import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Pagine di contenuto. Ogni file sta in  src/content/docs/<lingua>/<sezione>/<chiave>.mdx
 * - la cartella <sezione> è la chiave della sezione (vedi src/config/sections.ts)
 * - <chiave> è uguale nelle due lingue: serve ad abbinare una pagina alla sua traduzione
 * - "segment" è la parte finale dell'indirizzo, tradotta nella lingua della pagina
 */
const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    segment: z.string(),
    order: z.number().default(100),
    sim: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

export const collections = { docs };
