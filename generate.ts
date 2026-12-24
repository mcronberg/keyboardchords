import { createServer } from "vite";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { brand } from "./src/brand.ts";
import { route, roots, rootName, chords, notes } from "./src/music.ts";
const base = "/keyboardchords/";
const origin = "https://mcronberg.github.io";
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true },
});
const App = (await server.ssrLoadModule("/src/App.tsx")).default;
const template = readFileSync("dist/index.html", "utf8");
const urls: string[] = [];
const notices = [
  "react/LICENSE",
  "react-dom/LICENSE",
  "scheduler/LICENSE",
  "lucide-react/LICENSE",
  "vexflow/LICENSE",
  "vexflow/licenses/structured-clone-es.md",
  "vexflow/licenses/Bravura.txt",
  "vexflow/licenses/Academico.txt",
  "@fontsource-variable/dm-sans/LICENSE",
  "@fontsource-variable/manrope/LICENSE",
].map((file) => file + "\n\n" + readFileSync("node_modules/" + file, "utf8"));
notices.unshift(readFileSync("LICENSE", "utf8"));
notices.push(
  "Kawai grand piano samples · Versilian Community Sample Library\nhttps://github.com/sgossner/VCSL\nCC0 1.0 · https://creativecommons.org/publicdomain/zero/1.0/",
);
writeFileSync(
  "dist/licenses.txt",
  notices.join("\n\n--------------------\n\n"),
);
for (const size of [192, 512])
  await sharp("public/icon.svg")
    .resize(size)
    .png()
    .toFile("dist/icon-" + size + ".png");
function page(da: boolean, r = -1, id = "", path = route(da, r, id)) {
  const t = chords.find((c) => c.id === id);
  const flat = [1, 3, 8, 10].includes(r);
  const name = r < 0 ? "" : rootName(r, flat);
  const title =
    (t
      ? name + t.symbol + " · " + t.names[+!da]
      : r < 0
        ? da
          ? "Akkorder på klaver"
          : "Piano chord finder"
        : name + (da ? " på klaver" : " piano chords")) +
    " | " +
    brand;
  const desc =
    (t
      ? name +
        t.symbol +
        " (" +
        notes(r, flat, t.formula)
          .map((n) => n.name)
          .join(", ") +
        "). "
      : name + " ") +
    (da
      ? "Se klaverakkorder med noder og omvendinger. Hør akkorden og find tonerne på klaviaturet."
      : "Explore piano chords with sheet music and inversions. Hear each chord and see the notes on the keyboard.");
  const canonical = origin + route(da, r, id);
  const meta =
    "<title>" +
    title +
    '</title><meta name="description" content="' +
    desc +
    '"><link rel="canonical" href="' +
    canonical +
    '"><meta property="og:title" content="' +
    title +
    '"><meta property="og:description" content="' +
    desc +
    '"><meta property="og:url" content="' +
    canonical +
    '"><meta property="og:image" content="' +
    origin +
    base +
    'icon-512.png">' +
    ["da", "en"]
      .map(
        (l) =>
          '<link rel="alternate" hreflang="' +
          l +
          '" href="' +
          origin +
          route(l === "da", r, id) +
          '">',
      )
      .join("");
  const html = template
    .replace('lang="en"', 'lang="' + (da ? "da" : "en") + '"')
    .replace(/<title>[^<]*<\/title>/, meta)
    .replace(
      '<div id="root"></div>',
      () =>
        '<div id="root">' +
        renderToString(createElement(App, { path })) +
        "</div>",
    );
  const dir = "dist/" + path.slice(base.length);
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + "index.html", html);
  if (path !== base) urls.push(canonical);
}
page(false, -1, "", base);
for (const da of [true, false]) {
  page(da);
  roots.forEach((_, r) => {
    page(da, r);
    for (const t of chords) page(da, r, t.id);
  });
}
await server.close();
writeFileSync(
  "dist/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((u) => "<url><loc>" + u + "</loc></url>").join("") +
    "</urlset>",
);
const files = [
  "./",
  "licenses.txt",
  "app.webmanifest",
  "icon.svg",
  "app-qr.svg",
  "loop.wav",
  ...readdirSync("dist").filter((file) => file.endsWith(".mp3")),
  "icon-192.png",
  "icon-512.png",
  ...readdirSync("dist/piano").map((s) => "piano/" + s),
  ...readdirSync("dist/assets").map((s) => "assets/" + s),
];
const version = createHash("sha256")
  .update(files.join("|") + template + readFileSync("sw.js"))
  .digest("hex")
  .slice(0, 12);
writeFileSync(
  "dist/sw.js",
  readFileSync("sw.js", "utf8")
    .replace("VERSION", version)
    .replace("ASSETS", JSON.stringify(files)),
);
console.log(urls.length + " localized pages");
