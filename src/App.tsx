import { useEffect, useRef, useState } from "react";
import { Add, Lists } from "./Lists";
import { ListMusic } from "lucide-react";
import {
  ChevronRight,
  Settings,
  Heart,
  Search,
  X,
  Volume2,
  ArrowLeft,
  Download,
  Music2,
  Music,
} from "lucide-react";
import {
  chords,
  groups,
  roots,
  display,
  rootName,
  notes,
  invert,
  route,
  white,
  type Note,
} from "./music";
import { Piano, Staff, play } from "./Piano";
import pkg from "../package.json";
import { brand } from "./brand";
import { Listen } from "./Listen";
import { Headphones } from "lucide-react";
import { NoteGuide } from "./NoteGuide";
const profile = "https://github.com/mcronberg";
const repository = profile + "/keyboardchords";
const credits = [
  ["React, React DOM & Scheduler", "MIT", "https://react.dev/"],
  ["VexFlow", "MIT", "https://github.com/vexflow/vexflow"],
  ["Lucide", "ISC / MIT", "https://lucide.dev/"],
  [
    "structured-clone-es",
    "ISC",
    "https://github.com/antfu/structured-clone-es",
  ],
  ["Vite", "MIT", "https://vite.dev/"],
  ["TypeScript", "Apache 2.0", "https://www.typescriptlang.org/"],
  ["Sharp", "Apache 2.0", "https://sharp.pixelplumbing.com/"],
  ["Playwright", "Apache 2.0", "https://playwright.dev/"],
  ["Manrope", "OFL 1.1", "https://fontsource.org/fonts/manrope"],
  ["DM Sans", "OFL 1.1", "https://fontsource.org/fonts/dm-sans"],
  [
    "Bravura & Academico",
    "OFL 1.1",
    "https://github.com/steinbergmedia/bravura",
  ],
  ["VCSL · Kawai", "CC0", "https://github.com/sgossner/VCSL"],
];
const defaults = {
  danish: false,
  theme: 0,
  prefer: 0,
  labels: true,
  intervals: true,
  staff: true,
  multi: true,
  volume: 70,
  motion: true,
};
function read<T>(key: string, def: T): T {
  if (typeof window === "undefined") return def;
  try {
    return JSON.parse(localStorage.getItem(key)!) ?? def;
  } catch {
    return def;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
function norm(s: string) {
  return s
    .replace(/[#♯]/g, "#")
    .replace(/♭/g, "b")
    .replace(/[ ()]/g, "")
    .toLowerCase();
}
function Inversion({
  entry,
  ns,
  index,
  settings: s,
  da,
  symbol,
}: {
  ns: Note[];
  index: number;
  settings: typeof defaults;
  da: boolean;
  symbol: string;
  entry: import("./sequence").Entry;
}) {
  const [active, set] = useState<number[]>([]);
  const timeout = useRef<number>(0);
  function hit(keys: number[]) {
    play(keys, s.volume);
    set(keys);
    clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => set([]), 650);
  }
  return (
    <article>
      <div className="row">
        <div>
          <small>
            {index
              ? da
                ? index + ". omvending"
                : ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth"][
                    index
                  ] + " inversion"
              : da
                ? "Grundstilling"
                : "Root position"}
          </small>
          <h2>
            {symbol}
            {index ? "/" + display(ns[0].name, s.danish) : ""}
          </h2>
        </div>
        <button
          className="listen"
          aria-label={da ? "Afspil" : "Play"}
          onClick={() => hit(ns.map((t) => t.n))}
        >
          <Volume2 size={20} />
          {da ? "Afspil" : "Play"}
        </button>
      </div>
      {s.staff && <Staff ns={ns} />}
      <Piano ns={ns} {...s} hit={(n) => hit([n])} active={active} />
      <div className="tones">
        {ns.map((t) => (
          <span key={t.n}>
            {display(t.name, s.danish)}
            {s.intervals && <small>{t.degree}</small>}
          </span>
        ))}
      </div>
      <Add entry={entry} da={da} />
    </article>
  );
}
export default function App({
  path = location.pathname + location.search,
}: {
  path?: string;
}) {
  const url = new URL(path, "https://mcronberg.github.io");
  const [, , lang, , slug, id] = url.pathname.split("/");
  const da = lang === "da",
    L = (a: string, b: string) => (da ? a : b);
  const r = roots.indexOf(slug),
    c = chords.find((t) => t.id === id);
  const [s, setS] = useState(() => ({
    ...defaults,
    ...read("preferences", defaults),
  }));
  const [favorites, setFav] = useState(() => read<string[]>("favorites", []));
  const [recent] = useState(() => read<string[]>("recent", []));
  const [query, setQuery] = useState("");
  const [install, setInstall] = useState<
    (Event & { prompt: () => void }) | null
  >(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState(0);
  const lists = L("Akkordfølger", "Progressions");
  const guide = L("Nodehjælp", "Note finder");
  function navigate(n: number) {
    if (n === tab) n = 0;
    location.hash =
      n === 4
        ? "play"
        : n === 3
          ? "notes"
          : n === 2
            ? "list"
            : n === 1
              ? "favorites"
              : "";
  }
  useEffect(() => {
    function sync() {
      setTab(
        location.hash === "#play"
          ? 4
          : location.hash === "#notes"
            ? 3
            : location.hash === "#list"
              ? 2
              : location.hash === "#favorites"
                ? 1
                : 0,
      );
      window.scrollTo(0, 0);
    }
    if (location.hash) sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const key = r + "/" + id;
  useEffect(() => {
    document.documentElement.lang = lang;
    if (c)
      save("recent", [key, ...recent.filter((k) => k !== key)].slice(0, 8));
    function offer(e: Event) {
      e.preventDefault();
      setInstall(e as NonNullable<typeof install>);
    }
    window.addEventListener("beforeinstallprompt", offer);
    return () => window.removeEventListener("beforeinstallprompt", offer);
  }, []);
  useEffect(() => {
    const heading =
      tab === 4
        ? L("Spil med", "Play along")
        : tab === 3
          ? guide
          : tab === 2
            ? lists
            : tab === 1
              ? L("Favoritter", "Favorites")
              : c
                ? name(r) + c.symbol + " · " + c.names[+!da]
                : r >= 0
                  ? name(r) + L(" på klaver", " piano chords")
                  : L("Akkorder på klaver", "Piano chord finder");
    document.title = heading + " | " + brand;
  }, [tab, s.danish, s.prefer]);
  function change(p: Partial<typeof defaults>) {
    const value = { ...s, ...p };
    save("preferences", value);
    setS(value);
  }
  function flat(n: number) {
    return s.prefer
      ? s.prefer === 2
      : n === r && url.searchParams.has("sign")
        ? url.searchParams.get("sign") === "flat"
        : [1, 3, 8, 10].includes(n);
  }
  function name(n: number, f = flat(n)) {
    return display(rootName(n, f), s.danish);
  }
  function href(n: number, ch = "", f = flat(n)) {
    return (
      route(da, n, ch) +
      (white(n) || f === [1, 3, 8, 10].includes(n)
        ? ""
        : f
          ? "?sign=flat"
          : "?sign=sharp")
    );
  }
  function label(n: number) {
    return white(n) || s.prefer ? (
      name(n)
    ) : (
      <>
        {name(n, false)} <em>/</em> {name(n, true)}
      </>
    );
  }
  const home = route(da);
  function favorite() {
    const list = favorites.includes(key)
      ? favorites.filter((k) => k !== key)
      : [key, ...favorites];
    setFav(list);
    save("favorites", list);
  }
  function saved(list: string[], title: string) {
    return (
      <section>
        <h2>{title}</h2>
        <div className="chips">
          {list.map((k) => {
            const [n, ch] = k.split("/"),
              item = chords.find((t) => t.id === ch);
            return (
              item && (
                <a key={k} href={href(+n, ch)}>
                  {name(+n) + item.symbol}
                </a>
              )
            );
          })}
        </div>
        {!list.length && (
          <p>
            {L(
              "Tryk på hjertet ved en akkord for at gemme den her.",
              "Tap the heart on a chord to save it here.",
            )}
          </p>
        )}
      </section>
    );
  }
  const q = norm(query.replace(/^([a-hA-H][#b♯♭]?)M(?=7|9|13|$)/, "$1maj"));
  const results = q
    ? roots
        .flatMap((_, n) =>
          [false, ...(white(n) ? [] : [true])].flatMap((f) =>
            chords.map((t) => ({ n, f, t, title: name(n, f) + t.symbol })),
          ),
        )
        .filter(({ n, f, t, title }) =>
          [
            title,
            name(n, f) + t.names[+!da],
            ...(t.alias ? [name(n, f) + t.alias] : []),
          ].some((a) => norm(a).startsWith(q)),
        )
        .sort(
          (a, b) =>
            Number(norm(b.title) === q) - Number(norm(a.title) === q) ||
            a.title.length - b.title.length,
        )
        .slice(0, 12)
    : [];
  function search() {
    return (
      <div className="search">
        <Search size={21} />
        <input
          aria-label={L("Søg", "Search")}
          placeholder={L(
            "Søg efter en akkord, fx Cmaj7 eller F#m",
            "Search for a chord, e.g. Cmaj7 or F#m",
          )}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQuery("");
            if (e.key === "Enter" && results.length)
              location.href = href(results[0].n, results[0].t.id, results[0].f);
          }}
        />
        {query && (
          <button aria-label={L("Ryd", "Clear")} onClick={() => setQuery("")}>
            <X />
          </button>
        )}
        {q && (
          <div className="results">
            {results.map(({ n, f, t, title }) => (
              <a key={title} href={href(n, t.id, f)}>
                <strong>{title}</strong>
                {t.names[+!da]}
              </a>
            ))}
            {!results.length && (
              <p>{L("Ingen akkorder fundet", "No chords found")}</p>
            )}
          </div>
        )}
      </div>
    );
  }
  const options = [
    ["danish", "Tonenavne", "Note names", ["B / B♭", "H / B"]],
    [
      "theme",
      "Tema",
      "Theme",
      [L("System", "System"), L("Lyst", "Light"), L("Mørkt", "Dark")],
    ],
    ["prefer", "Fortegn", "Accidentals", ["Auto", "♯", "♭"]],
  ] as const;
  const toggles = [
    ["labels", "Tonenavne på tangenter", "Key labels"],
    ["intervals", "Intervaller", "Intervals"],
    ["staff", "Noder", "Sheet music"],
    ["multi", "Farver efter interval", "Interval colors"],
    ["motion", "Animationer", "Animations"],
  ] as const;
  const settings = L("Indstillinger", "Settings");
  return (
    <div className={"app theme" + s.theme + (s.motion ? "" : " still")}>
      <header>
        <div className="wrap row">
          <a className="logo" href={home}>
            <img src="/keyboardchords/icon.svg" width="38" alt="" />
            {brand}
          </a>
          <nav>
            <button
              className={"guideNav " + (tab === 3 ? "selected" : "")}
              onClick={() => navigate(3)}
            >
              <Music2 size={20} />
              {guide}
            </button>
            <button
              aria-label={lists}
              className={tab === 2 ? "selected" : ""}
              onClick={() => navigate(2)}
            >
              <ListMusic size={21} />
              <span>{lists}</span>
            </button>
            <button
              className={tab === 1 ? "selected" : ""}
              aria-label={L("Favoritter", "Favorites")}
              onClick={() => navigate(1)}
            >
              <Heart size={20} />
              <span>{L("Favoritter", "Favorites")}</span>
            </button>
            <button
              aria-label={settings}
              onClick={() => dialog.current?.showModal()}
            >
              <Settings size={21} />
            </button>
          </nav>
        </div>
      </header>
      <main className="wrap">
        {tab === 4 ? (
          <Listen da={da} s={s} back={() => navigate(0)} />
        ) : tab === 3 ? (
          <NoteGuide da={da} s={s} back={() => navigate(0)} />
        ) : tab === 2 ? (
          <Lists s={s} da={da} back={() => navigate(0)} />
        ) : tab ? (
          <>
            <button onClick={() => navigate(0)}>
              <ArrowLeft />
              {L("Tilbage", "Back")}
            </button>
            {saved(favorites, L("Favoritter", "Favorites"))}
          </>
        ) : r < 0 ? (
          <>
            <div className="hero">
              <div className="art" aria-hidden="true">
                <Music2 />
                <Music />
                <i>✦</i>
                <b>✦</b>
                <div className="instrument">
                  {Array.from({ length: 14 }, (_, i) => (
                    <span key={i} />
                  ))}
                </div>
              </div>
              <div className="intro">
                <div className="eyebrow">
                  <span />{" "}
                  {L("Interaktiv akkordbog", "Interactive chord library")}
                </div>
                <h1>
                  {L("Find din akkord", "Find your chord")}
                  <i>.</i>
                </h1>
                {search()}
              </div>
            </div>
            <button className="openLoop" onClick={() => navigate(4)}>
              <Headphones size={22} />
              <strong>{L("Spil med", "Play along")}</strong>
              <small>
                {L("Hør akkorderne i takt", "Hear chords in rhythm")}
              </small>
              <ChevronRight size={18} />
            </button>
            <div className="shortcuts">
              <button className="mobilelist" onClick={() => navigate(2)}>
                <ListMusic size={20} />
                {lists}
              </button>
              <button className="mobilelist" onClick={() => navigate(3)}>
                <Music2 size={20} />
                {guide}
              </button>
            </div>
            <section>
              <div className="row heading">
                <h2>{L("Vælg grundtone", "Choose a root note")}</h2>
                <small>
                  {L("12 grundtoner", "12 root notes")} · {chords.length}{" "}
                  {L("akkordtyper", "chord types")}
                </small>
              </div>
              <div className="grid">
                {roots.map((slug, n) => (
                  <a className="card" key={slug} href={href(n)}>
                    <div className="row">
                      <strong>{label(n)}</strong>
                      <ChevronRight size={20} />
                    </div>
                    <Piano ns={notes(n, false, ["1"])} />
                  </a>
                ))}
              </div>
            </section>
            {!!recent.length &&
              saved(recent, L("Senest viste", "Recently viewed"))}
          </>
        ) : (
          <>
            <div className="row sub">
              <a href={c ? href(r) : home}>
                <ArrowLeft size={18} />
                {c
                  ? name(r) + L("-akkorder", " chords")
                  : L("Alle grundtoner", "All root notes")}
              </a>
              {search()}
            </div>
            <div className="chips roots">
              {roots.map((a, n) => (
                <a
                  className={n === r ? "current" : ""}
                  href={href(n, c?.id)}
                  key={a}
                >
                  {label(n)}
                </a>
              ))}
            </div>
            {!c ? (
              <>
                <h1>{name(r) + L("-akkorder", " chords")}</h1>
                {groups.map((g, i) => (
                  <section key={i}>
                    <h2>{g[+!da]}</h2>
                    <div className="grid">
                      {chords
                        .filter((t) => t.group === i)
                        .map((t) => (
                          <a className="card" key={t.id} href={href(r, t.id)}>
                            <div className="row">
                              <strong>{name(r) + t.symbol}</strong>
                              <ChevronRight size={20} />
                            </div>
                            <small>{t.names[+!da]}</small>
                            <Piano
                              ns={notes(r, flat(r), t.formula)}
                              multi={s.multi}
                            />
                          </a>
                        ))}
                    </div>
                  </section>
                ))}
              </>
            ) : (
              <>
                <div className="title">
                  <h1>{name(r) + c.symbol}</h1>
                  <button
                    aria-label={L("Favorit", "Favorite")}
                    aria-pressed={favorites.includes(key)}
                    onClick={favorite}
                  >
                    <Heart
                      fill={favorites.includes(key) ? "#ef6483" : "none"}
                    />
                  </button>
                </div>
                <p>
                  {c.names[+!da]} ·{" "}
                  {notes(r, flat(r), c.formula)
                    .map((t) => display(t.name, s.danish))
                    .join(" – ")}
                </p>
                <div className="inversions">
                  {c.formula.map((_, i) => (
                    <Inversion
                      entry={{
                        root: r,
                        flat: flat(r),
                        id: c.id,
                        bass: invert(notes(r, flat(r), c.formula), i)[0].n % 12,
                      }}
                      key={i}
                      index={i}
                      ns={invert(notes(r, flat(r), c.formula), i)}
                      settings={s}
                      da={da}
                      symbol={name(r) + c.symbol}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </main>
      <footer className="wrap row">
        <div className="byline">
          <span>
            {brand} v{pkg.version}
          </span>
          <a href={profile}>mcronberg</a>
          <a href={repository}>GitHub</a>
        </div>
        <button onClick={() => dialog.current?.showModal()}>{settings}</button>
      </footer>
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="panel">
          <div className="row">
            <h2>{settings}</h2>
            <button
              aria-label={L("Luk", "Close")}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <label>
            {L("Sprog", "Language")}
            <select
              value={lang}
              onChange={(e) => {
                localStorage.setItem("language", e.target.value);
                location.href = route(!da, r, id) + url.search + location.hash;
              }}
            >
              <option value="da">Dansk</option>
              <option value="en">English</option>
            </select>
          </label>
          {options.map(([k, a, b, opts]) => (
            <label key={k}>
              {L(a, b)}
              <select
                value={+s[k]}
                onChange={(e) =>
                  change({
                    [k]: k === "danish" ? !!+e.target.value : +e.target.value,
                  })
                }
              >
                {opts.map((o, i) => (
                  <option key={i} value={i}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {toggles.map(([k, a, b]) => (
            <label key={k}>
              {L(a, b)}
              <input
                type="checkbox"
                checked={s[k]}
                onChange={() => change({ [k]: !s[k] })}
              />
            </label>
          ))}
          <label>
            {L("Lydstyrke", "Volume")} {s.volume}%
            <input
              type="range"
              value={s.volume}
              onChange={(e) => change({ volume: +e.target.value })}
            />
          </label>
          <button
            onClick={() => {
              change(defaults);
              localStorage.removeItem("language");
              const auto = navigator.language.startsWith("da");
              if (auto !== da) location.href = route(auto, r, id);
            }}
          >
            {L("Nulstil indstillinger", "Reset settings")}
          </button>
          {install ? (
            <button
              onClick={() => {
                install.prompt();
                setInstall(null);
              }}
            >
              <Download />
              {L("Installer app", "Install app")}
            </button>
          ) : (
            <p>
              {L(
                "Installation: Vælg “Føj til hjemmeskærm” eller “Installer app” i browserens menu, hvis muligheden vises.",
                "To install, choose “Add to Home Screen” or “Install app” in your browser menu if available.",
              )}
            </p>
          )}
          <div className="appQR">
            <strong>{L("Del appen", "Share the app")}</strong>
            <p>
              {L(
                "Scan med kameraet på en anden enhed.",
                "Scan with the camera on another device.",
              )}
            </p>
            <a
              href="https://mcronberg.github.io/keyboardchords/"
              target="_blank"
              rel="noopener"
            >
              <img
                src="/keyboardchords/app-qr.svg"
                width="205"
                height="205"
                alt={L("QR-kode til ", "QR code for ") + brand}
              />
              mcronberg.github.io/keyboardchords/
            </a>
          </div>
          <details className="credits">
            <summary>
              {L("Open source og licenser", "Open source and licenses")}
            </summary>
            <ul>
              <li>
                <a href={repository + "/blob/main/LICENSE"}>{brand}</a>
                <small>MIT</small>
              </li>
              {credits.map(([name, license, url]) => (
                <li key={name}>
                  <a href={url}>{name}</a>
                  <small>{license}</small>
                </li>
              ))}
            </ul>
            <a
              href="/keyboardchords/licenses.txt"
              target="_blank"
              rel="noopener"
            >
              {L(
                "Læs licenser for filer i appen",
                "Read licenses for bundled files",
              )}
            </a>
          </details>
          <details>
            <summary>
              {brand} v{pkg.version}
            </summary>
            <p>
              {L(
                "Akkordfølger og offline klaverlyd fra VCSL (Kawai, CC0).",
                "Progressions and offline piano samples from VCSL (Kawai, CC0).",
              )}
            </p>
            <a href={repository}>GitHub · mcronberg/keyboardchords</a>
          </details>
        </div>
      </dialog>
    </div>
  );
}
