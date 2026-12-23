# Keyboard Chords

[Åbn akkordbogen](https://mcronberg.github.io/KeyboardChords/)

En dansk og engelsk PWA til klaver bygget med React, TypeScript, Vite og VexFlow. Browseren beregner alle omvendinger i tæt beliggenhed. For udvidede akkorder vises hele tonesættet, også når en pianist normalt ville udelade toner eller fordele dem mellem hænderne.

## Lokal udvikling

Brug Node 24 og npm. Kør `npm ci` og derefter `npm run dev`. Projektets basissti er `/KeyboardChords/`.

- `npm test` tester akkordmotoren.
- `npm run build` typekontrollerer og genererer HTML, sitemap, PWA-ikoner og service worker i dist.
- `npm run preview` viser produktionsbuildet.
- `node tests/browser.mjs` starter sin egen preview på port 4173 og tester lokalt i Microsoft Edge efter et build.

## Udgivelse

Push til main udløser test, build og deployment til GitHub Pages. Kun dist offentliggøres. Opdater versionen med npm version, og dokumentér ændringen i CHANGELOG.md. Ved domæneskift skal basissti, canonical-links og manifest kontrolleres.

Indstillinger, seneste opslag og favoritter gemmes lokalt i browseren. Lyd dannes i Web Audio ved tryk på en tangent eller akkord. Appen kan bruges offline efter første fulde indlæsning.
