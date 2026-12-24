# Alvin's App

## Licens

Projektets egen kode udgives under [MIT-licensen](LICENSE). Tredjepartsbiblioteker, skrifttyper og lydoptagelser beholder deres respektive licenser. De medfølgende licenstekster findes under Indstillinger i appen.

## Deling og nodehjælp

QR-koden under Indstillinger åbner appens forside uden at dele lokale data.

I Nodehjælp kan du navngive flere lister og tilføje en tone flere gange. Tryk på en gemt tone for at flytte, erstatte eller fjerne den. Vælg **Øv** og brug **Næste** i dit eget tempo. Med **Skjul hjælp** kan du finde den rigtige tangent uden at se tonenavnet.

Vælg **Kopiér akkordfølge**. Send teksten inklusive den første linje, og indsæt den i feltet til becifringer på modtagerens enhed. Vælg **Importér**. Den viste toneart følger med, og den importerede liste starter på nul halvtoners transponering.

I **Nodehjælp** kan du vælge en enkelt tone på G-nøglen eller klaviaturet og gemme tonen på en lokal liste. Fortegn gælder den valgte tone. Hver ny position på nodelinjerne starter uden fortegn.

Brug listeikonet til at oprette en navngivet akkordfølge. Indsæt becifringer adskilt af mellemrum eller linjeskift, eller vælg en omvending i akkordbogen. Hver akkord vises i sin egen række. Øvevisningen følger dit eget tempo. Lister gemmes kun i den aktuelle browser.

## Lyd

Alle fem øvelser har to indspilninger fra OpenAI Sound. Vælg hele akkorder eller én tone ad gangen. Ved skift af spillemåde starter den aktuelle takt forfra. Lydfilerne gemmes offline. Vælg 60, 70, 80, 100 eller 120 BPM.

De tre nye øvelser bygger på [poprundgangen I–V–vi–IV](https://en.wikipedia.org/wiki/I%E2%80%93V%E2%80%93vi%E2%80%93IV_progression), [jazzens ii–V–I](https://www.pianoscales.org/jazz.html) og [12-takters blues](https://www.pianoscales.org/12-bar-blues.html). Optagelsernes lydstyrke er tilpasset. I bluesoptagelsen med hele akkorder er anden takt erstattet af en C7-takt fra samme optagelse.

I [Spil med](https://mcronberg.github.io/keyboardchords/da/#play) kan man høre et klaverloop og følge akkorderne på skærmen. Optagelsen i public/loop.wav er genereret med OpenAI Sound. Visningen følger lydfilens afspilningstid. Tempoet kan ændres uden at skifte toneart.

De 14 enkelttoner i public/piano er fra [Versilian Community Sample Library](https://github.com/sgossner/VCSL) under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Kilden er Grand Piano, Kawai, Sustains, v3_rr1_Player. Tonerne er afkortet til 5 sekunder med udtoning og gemt som MP3 i stereo med 128 kbit/s. Filnavnet angiver MIDI-tonen. De mellemliggende toner dannes ved at justere afspilningshastigheden.

[Åbn akkordbogen](https://mcronberg.github.io/keyboardchords/)

En dansk og engelsk PWA til klaver bygget med React, TypeScript, Vite og VexFlow. Browseren beregner alle omvendinger i tæt beliggenhed. For udvidede akkorder vises hele tonesættet, også når en pianist normalt ville udelade toner eller fordele dem mellem hænderne.

## Lokal udvikling

Brug Node 24 og npm. Kør `npm ci` og derefter `npm run dev`. Projektets basissti er `/keyboardchords/`.

- `npm test` tester akkordmotoren.
- `npm run build` typekontrollerer og genererer HTML, sitemap, PWA-ikoner og service worker i dist.
- `npm run preview` viser produktionsbuildet.
- `node tests/browser.mjs` starter sin egen preview på port 4173 og tester lokalt i Microsoft Edge efter et build.

## Udgivelse

Push til main udløser test, build og deployment til GitHub Pages. Kun dist offentliggøres. Opdater versionen med npm version, og dokumentér ændringen i CHANGELOG.md. Ved domæneskift skal basissti, canonical-links og manifest kontrolleres.

Indstillinger, seneste opslag og favoritter gemmes lokalt i browseren. Lyd dannes i Web Audio ved tryk på en tangent eller akkord. Appen kan bruges offline efter første fulde indlæsning.
