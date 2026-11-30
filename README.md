# Didattica Embedded

**[Apri il sito in italiano](https://monterubbianosimone.github.io/didattica-embedded/it/)** · [English version](https://monterubbianosimone.github.io/didattica-embedded/en/)

Sito didattico sui sistemi embedded, in italiano e inglese, con simulazioni interattive.
È un sito **statico**: tutto (calcoli, grafica 3D, ricerca) gira nel browser di chi lo visita, il server spedisce solo i file.

## Tecnologie

| Cosa | Strumento |
|---|---|
| Generatore del sito | [Astro](https://astro.build) 7 |
| Pagine di contenuto | Markdown / MDX (testo + componenti) |
| Simulazioni | TypeScript + [three.js](https://threejs.org) |
| Formule | KaTeX (impaginate durante la build) |
| Ricerca | [Pagefind](https://pagefind.app) (indice creato dopo la build, nessun server) |
| Font | Inter e Space Grotesk ospitati nel sito (niente Google Fonts) |

## Comandi

Serve Node.js 22.23 o più recente.

```bash
npm install        # una volta sola, scarica le dipendenze
npm run dev        # sito in sviluppo su http://localhost:4321 (si aggiorna da solo)
npm run build      # costruisce il sito in dist/ e crea l'indice di ricerca
npm run preview    # mostra il sito costruito (qui funziona anche la ricerca)
```

## Struttura

```
src/
  config/sections.ts        elenco delle sezioni (nomi e indirizzi nelle due lingue)
  content/docs/<lingua>/<sezione>/<chiave>.mdx   le pagine
  components/sims/          componenti Astro dei simulatori (markup)
  sims/
    core/                   codice comune: fisica, formattazione numeri, 3D, grafici SVG, controlli
    bonds/                  atomo a gusci, legame covalente, cristallo e bande
    timing/                 flip-flop: setup, hold, metastabilità, percorso tra registri
    basics/                 fondamenti: tensione, corrente, resistenza, condensatore (cornice e grafici comuni)
    lattice/                reticolo cristallino: drogaggio, elettroni liberi e lacune
    diode/                  diodo a giunzione pn
    mosfet/                 simulatore NMOS/PMOS (logica + testi IT/EN)
    moscap/                 simulatore del condensatore MOS (logica + testi IT/EN)
  i18n/index.ts             testi dell'interfaccia del sito nelle due lingue
  layouts/                  impaginazione: Base (testata, piè di pagina), Doc (pagina con indice laterale)
  pages/                    percorsi: /it/…, /en/…, ricerca, 404
  styles/                   global.css (sito), sim.css (simulatori)
public/                     file copiati così come sono (favicon)
```

Gli indirizzi sono `/it/<sezione>/<pagina>/` e `/en/<section>/<page>/`. La radice `/` manda alla versione italiana, o a quella inglese se il browser non è in italiano.

## Aggiungere una pagina

Crea due file con lo **stesso nome** (la "chiave"), uno per lingua:

```
src/content/docs/it/components/diodo.mdx
src/content/docs/en/components/diodo.mdx
```

Intestazione di ogni file:

```yaml
---
title: Il diodo
description: Una frase che compare sotto il titolo, negli elenchi e nei risultati di ricerca.
segment: diodo          # ultima parte dell'indirizzo, nella lingua della pagina
order: 7                # posizione nell'indice della sezione
sim: false              # true se la pagina contiene una simulazione
---
```

Formule: `$V_{GS}$` dentro il testo, `$$ … $$` su righe separate per le formule in evidenza.
Riquadri di nota: `<div class="note"> … </div>` (lascia una riga vuota dopo l'apertura e prima della chiusura).

## Aggiungere una sezione

1. Aggiungi la sezione in `src/config/sections.ts` (chiave, indirizzo e testi in IT e EN).
2. Crea le cartelle `src/content/docs/it/<chiave>/` e `src/content/docs/en/<chiave>/` con le pagine.

La sezione compare da sola nella testata, nella home e nella ricerca.

## Inserire un simulatore in una pagina

```mdx
import MosfetSim from '../../../../components/sims/MosfetSim.astro';

<MosfetSim type="n" lang="it" />
```

Disponibili: `BondsSim` (atomo, legame, cristallo: `tab="atom"`, `"bond"` o `"crystal"`), `LatticeSim` (reticolo, `type={0}` intrinseco, `{1}` tipo n, `{2}` tipo p), `DiodeSim`, `MoscapSim`, `MosfetSim` (`type="n"` o `"p"`), `BasicsSim` (fondamenti, `kind="voltage"`, `"current"`, `"resistance"` o `"capacitor"`), `TimingSim` (dentro il flip-flop), `SetupHoldSteps` (disegno a fasi, `kind="setup"` o `"hold"`) e `TimingPathSim` (percorso tra due flip-flop). Ogni simulatore carica three.js solo nelle pagine che lo usano, e si ferma quando non è visibile sullo schermo.

### Scriverne uno nuovo

1. Crea `src/sims/<nome>/strings.ts` con i testi nelle due lingue e `src/sims/<nome>/<nome>.ts` con una funzione `init<Nome>(root)`.
2. Riusa `src/sims/core/`: costanti fisiche (`physics.ts`), numeri formattati per lingua (`format.ts`), scena 3D con rotazione e zoom (`three-kit.ts`), assi e frecce SVG (`svg.ts`), slider e memoria locale (`ui.ts`).
3. Crea il componente in `src/components/sims/` con il markup (gli elementi si cercano con `data-r="…"`) e uno `<script>` che chiama `init…`.

## Pubblicare

Il sito costruito è la cartella `dist/`: si può caricare su qualsiasi hosting di file statici.

**GitHub Pages** (già pronto): carica il progetto in un repository GitHub, poi in *Settings → Pages* scegli *Source: GitHub Actions*. A ogni push sul ramo `main` il workflow `.github/workflows/deploy.yml` costruisce e pubblica il sito su `https://<utente>.github.io/<repository>/`.

**Dominio tuo o altri hosting** (Cloudflare Pages, Netlify…): comando di build `npm run build`, cartella da pubblicare `dist`. Imposta le variabili `SITE` (es. `https://didatticaembedded.it`) e `BASE` (`/` se il sito sta nella radice del dominio).

## Note

- Le simulazioni usano modelli semplificati (MOSFET di livello 1 con effetto body, condensatore MOS con soluzione esatta di Poisson 1D): servono a capire, non a progettare.
- Le impostazioni dei simulatori e il tema scelto restano salvati nel browser di chi visita (localStorage).
- three.js è distribuito con licenza MIT, KaTeX con licenza MIT, Inter e Space Grotesk con licenza SIL Open Font License.
