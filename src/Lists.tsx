import { useState, useRef } from "react";
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Volume2,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Music2,
  Copy,
} from "lucide-react";
import { parseInput, exportSheet, voice, type Entry } from "./sequence";
import { display, pitch } from "./music";
import { Piano, play } from "./Piano";
type Sheet = { title: string; entries: Entry[]; shift: number };
type Book = { index: number; sheets: Sheet[] };
const empty = (): Sheet => ({ title: "", entries: [], shift: 0 });
function book(): Book {
  try {
    return (
      JSON.parse(localStorage.getItem("kc-sheets")!) ?? {
        index: 0,
        sheets: [empty()],
      }
    );
  } catch {
    return { index: 0, sheets: [empty()] };
  }
}
export function Add({ entry, da }: { entry: Entry; da: boolean }) {
  const [count, set] = useState(0);
  const [error, failed] = useState(false);
  return (
    <div className="addline">
      <button
        onClick={() => {
          const b = book();
          b.sheets[b.index].entries.push(entry);
          try {
            localStorage.setItem("kc-sheets", JSON.stringify(b));
            set(count + 1);
          } catch {
            failed(true);
          }
        }}
      >
        <Plus size={17} />
        {da ? "Tilføj til akkordfølge" : "Add to progression"}
      </button>
      {count > 0 && (
        <a href="#list">
          {da ? "Vis" : "View"} (+{count})
        </a>
      )}
      {error && <small>{da ? "Kunne ikke gemme" : "Cannot save"}</small>}
    </div>
  );
}
export function Lists({
  da,
  s,
  back,
}: {
  da: boolean;
  s: {
    danish: boolean;
    volume: number;
    labels: boolean;
    multi: boolean;
    motion: boolean;
  };
  back: () => void;
}) {
  const L = (a: string, b: string) => (da ? a : b);
  const [b, set] = useState(book);
  const [input, type] = useState("");
  const [practice, toggle] = useState(false);
  const [current, focus] = useState(0);
  const [error, failed] = useState(false);
  const rows = useRef<(HTMLElement | null)[]>([]);
  const sheet = b.sheets[b.index],
    items = sheet.entries;
  const { tokens, parsed, bad, shared, title } = parseInput(input, s.danish);
  const [copied, mark] = useState("");
  const [manual, showManual] = useState("");
  async function copy() {
    const text = exportSheet(sheet);
    try {
      await navigator.clipboard.writeText(text);
      mark(text);
      showManual("");
    } catch {
      showManual(text);
    }
  }
  function save(next: Book) {
    set(next);
    try {
      localStorage.setItem("kc-sheets", JSON.stringify(next));
      failed(false);
    } catch {
      failed(true);
    }
  }
  function edit(p: Partial<Sheet>) {
    save({
      ...b,
      sheets: b.sheets.map((v, i) => (i === b.index ? { ...v, ...p } : v)),
    });
  }
  function choose(next: Book) {
    mark("");
    showManual("");
    save(next);
    type("");
    focus(0);
  }
  function move(i: number, j: number) {
    const entries = items.slice();
    entries.splice(j, 0, ...entries.splice(i, 1));
    edit({ entries });
    focus(j);
  }
  function select(i: number) {
    focus(i);
    rows.current[i]?.scrollIntoView({
      block: "center",
      behavior: s.motion ? "smooth" : "instant",
    });
  }
  function listen(i: number, keys: number[]) {
    focus(i);
    void play(keys, s.volume);
  }
  const noun = L("Akkordfølge", "Progression");
  const defaultTitle = (n: number) => noun + " " + (n + 1);
  return (
    <div className="lists">
      <div className="row">
        <button onClick={practice ? () => toggle(false) : back}>
          <ArrowLeft size={18} />
          {practice ? L("Rediger", "Edit") : L("Tilbage", "Back")}
        </button>
        {items.length > 0 && !practice && (
          <button
            className="listen"
            onClick={() => {
              focus(0);
              toggle(true);
              window.scrollTo(0, 0);
            }}
          >
            <Music2 size={18} />
            {L("Øv", "Practice")}
          </button>
        )}
      </div>
      <h1>
        {practice
          ? sheet.title || defaultTitle(b.index)
          : L("Akkordfølger", "Progressions")}
      </h1>
      {!practice && (
        <div className="editor">
          <div className="tools">
            <select
              aria-label={noun}
              value={b.index}
              onChange={(e) => choose({ ...b, index: +e.target.value })}
            >
              {b.sheets.map((v, i) => (
                <option key={i} value={i}>
                  {v.title || defaultTitle(i)} ({v.entries.length})
                </option>
              ))}
            </select>
            <button
              onClick={() =>
                choose({
                  index: b.sheets.length,
                  sheets: [...b.sheets, empty()],
                })
              }
            >
              <Plus size={17} />
              {L("Ny", "New")}
            </button>
            <button
              aria-label={L("Slet akkordfølge", "Delete progression")}
              onClick={() => {
                if (
                  confirm(
                    L(
                      "Slet hele akkordfølgen?",
                      "Delete this entire progression?",
                    ),
                  )
                ) {
                  const sheets = b.sheets.filter((_, i) => i !== b.index);
                  choose({
                    index: 0,
                    sheets: sheets.length ? sheets : [empty()],
                  });
                }
              }}
            >
              <Trash2 size={18} />
            </button>
          </div>
          <input
            aria-label={L("Titel", "Title")}
            placeholder={L(
              "Giv din akkordfølge et navn",
              "Name your progression",
            )}
            value={sheet.title}
            onChange={(e) => edit({ title: e.target.value })}
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (bad >= 0 || !tokens.length) return;
              const entries = parsed.map((x) => x!);
              if (shared) {
                const next = { entries, title, shift: 0 };
                if (!items.length && !sheet.title) edit(next);
                else
                  choose({
                    index: b.sheets.length,
                    sheets: [...b.sheets, next],
                  });
                type("");
                return;
              }
              edit({ entries: [...items, ...entries] });
              type("");
            }}
          >
            <textarea
              rows={2}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              aria-label={L("Becifringer", "Chord symbols")}
              value={input}
              onChange={(e) => type(e.target.value)}
              placeholder={L(
                "Skriv eller indsæt becifringer med mellemrum",
                "Type or paste chord symbols separated by spaces",
              )}
            />
            <div className="row">
              <small>
                {bad >= 0
                  ? L("Ukendt akkord", "Unknown chord") +
                    " “" +
                    tokens[bad] +
                    "”"
                  : shared
                    ? L(
                        "Importér som en separat akkordfølge.",
                        "Import as a separate progression.",
                      )
                    : L(
                        "Også med bastone, fx C/E. Gemmes på denne enhed.",
                        "Slash chords like C/E work too. Saved on this device.",
                      )}
              </small>
              <button className="listen" disabled={!tokens.length || bad >= 0}>
                <Plus size={18} />
                {shared ? L("Importér", "Import") : L("Tilføj", "Add")}
              </button>
            </div>
          </form>
          {!!items.length && (
            <div className="share">
              <button type="button" className="listen" onClick={copy}>
                <Copy size={17} />
                {L("Kopiér akkordfølge", "Copy progression")}
              </button>
              <small role="status">
                {copied === exportSheet(sheet)
                  ? L(
                      "Kopieret. Send teksten, og indsæt den i feltet til becifringer på den anden enhed.",
                      "Copied. Send the text and paste it into the chord field on the other device.",
                    )
                  : L(
                      "Kopierer titel og viste akkorder med internationale tonenavne.",
                      "Copies the title and displayed chords using international note names.",
                    )}
              </small>
              {manual === exportSheet(sheet) && (
                <label>
                  {L(
                    "Markér og kopiér teksten manuelt",
                    "Select and copy the text manually",
                  )}
                  <textarea
                    readOnly
                    value={manual}
                    onFocus={(e) => e.target.select()}
                  />
                </label>
              )}
            </div>
          )}
        </div>
      )}
      {error && (
        <p role="alert">
          {L(
            "Ændringer er ikke gemt. Tjek browserens lagerplads.",
            "Changes not saved. Check browser storage.",
          )}
        </p>
      )}
      {!items.length ? (
        <p>
          {L(
            "Tilføj akkorder her eller fra en omvending i akkordbogen.",
            "Add chords here or from an inversion in the chord library.",
          )}
        </p>
      ) : (
        <>
          <div className="transport row">
            {practice ? (
              <>
                <button
                  disabled={current === 0}
                  onClick={() => select(current - 1)}
                >
                  <ChevronUp />
                  {L("Forrige", "Previous")}
                </button>
                <strong>
                  {current + 1} / {items.length}
                </strong>
                <button
                  className="listen"
                  disabled={current === items.length - 1}
                  onClick={() => select(current + 1)}
                >
                  {L("Næste", "Next")}
                  <ChevronDown />
                </button>
              </>
            ) : (
              <>
                <strong>
                  {items.length} {L("akkorder", "chords")}
                </strong>
                <div>
                  <button
                    aria-label={L("En halvtone ned", "Down a semitone")}
                    onClick={() => edit({ shift: sheet.shift - 1 })}
                  >
                    −
                  </button>
                  <button
                    title={L("Nulstil transponering", "Reset transposition")}
                    onClick={() => edit({ shift: 0 })}
                  >
                    {sheet.shift > 0 ? "+" : ""}
                    {sheet.shift} {L("halvtoner", "semitones")}
                  </button>
                  <button
                    aria-label={L("En halvtone op", "Up a semitone")}
                    onClick={() => edit({ shift: sheet.shift + 1 })}
                  >
                    +
                  </button>
                </div>
              </>
            )}
          </div>
          {items.map((entry, i) => {
            const { ns, title } = voice(entry, s.danish, sheet.shift);
            const original = voice(entry, s.danish);
            return (
              <article
                ref={(el) => {
                  rows.current[i] = el;
                }}
                className={current === i ? "chosen" : ""}
                key={i}
                onClick={() => focus(i)}
              >
                <div className="row">
                  <div className="chordname">
                    <small>{i + 1}</small>
                    <h2>{title}</h2>
                  </div>
                  <button
                    className="listen"
                    aria-label={L("Afspil", "Play") + " " + title}
                    onClick={() =>
                      listen(
                        i,
                        ns.map((t) => t.n),
                      )
                    }
                  >
                    <Volume2 size={18} />
                    {L("Afspil", "Play")}
                  </button>
                </div>
                <Piano ns={ns} {...s} hit={(n) => listen(i, [n])} />
                <div className="spelling">
                  {ns.map((n) => display(n.name, s.danish)).join(" · ")}
                </div>
                {!practice && (
                  <div className="tools" onClick={(e) => e.stopPropagation()}>
                    <select
                      aria-label={L("Bastone", "Bass note")}
                      value={entry.bass ?? entry.root}
                      onChange={(e) =>
                        edit({
                          entries: items.map((v, j) =>
                            j === i ? { ...v, bass: +e.target.value } : v,
                          ),
                        })
                      }
                    >
                      {[
                        ...new Set([
                          ...original.base.map((n) => pitch(n.n)),
                          entry.bass ?? entry.root,
                        ]),
                      ].map((bass) => (
                        <option key={bass} value={bass}>
                          {
                            voice({ ...entry, bass }, s.danish, sheet.shift)
                              .title
                          }
                        </option>
                      ))}
                    </select>
                    <button
                      disabled={i === 0}
                      aria-label={L("Flyt op", "Move up")}
                      onClick={() => move(i, i - 1)}
                    >
                      <ArrowUp size={18} />
                    </button>
                    <button
                      disabled={i === items.length - 1}
                      aria-label={L("Flyt ned", "Move down")}
                      onClick={() => move(i, i + 1)}
                    >
                      <ArrowDown size={18} />
                    </button>
                    <button
                      aria-label={L("Fjern", "Remove")}
                      onClick={() => {
                        edit({ entries: items.filter((_, j) => j !== i) });
                        focus(Math.max(0, i - 1));
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </>
      )}
    </div>
  );
}
