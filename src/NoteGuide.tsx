import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Plus,
  Undo2,
  Volume2,
  Trash2,
  ArrowRight,
  Music2,
} from "lucide-react";
import { display, pitch, rootName } from "./music";
import { Piano, play } from "./Piano";

const steps = Array.from(
  { length: 15 },
  (_, i) => [0, 2, 4, 5, 7, 9, 11][i % 7] + 12 * Math.floor(i / 7),
);
type Selection = { step: number; sign: number };
function tone({ step, sign }: Selection) {
  const n = steps[step] + sign;
  return {
    n,
    name: "CDEFGAB"[step % 7] + (sign < 0 ? "♭" : sign ? "♯" : ""),
    degree: "1",
  };
}
type Book = { index: number; lists: { title: string; notes: Selection[] }[] };
const storage = "kc-note-lists";
function load(): Book {
  const first: Book = { index: 0, lists: [{ title: "", notes: [] }] };
  try {
    const book = localStorage.getItem(storage);
    if (book) return JSON.parse(book);
    first.lists[0].notes =
      JSON.parse(localStorage.getItem("kc-noteguide")!) ?? [];
  } catch {
    return first;
  }
  return first;
}
export function NoteGuide({
  da,
  s,
  back,
}: {
  da: boolean;
  s: { danish: boolean; prefer: number; volume: number };
  back: () => void;
}) {
  const L = (a: string, b: string) => (da ? a : b);
  const [picked, set] = useState<Selection>({ step: 0, sign: 0 });
  const [book, store] = useState(load);
  const list = book.lists[book.index],
    saved = list.notes;
  const [cursor, at] = useState(-1);
  const [practice, training] = useState(false);
  const [hint, show] = useState(true);
  const [answer, check] = useState<number | null>(null);
  const selected = practice ? saved[cursor] : picked;
  const listName = (i: number) =>
    book.lists[i].title.trim() || L("Nodeliste ", "Note list ") + (i + 1);
  const [error, failed] = useState(false);
  useEffect(() => {
    void import("vexflow/bravura");
  }, []);
  function save(next: Book) {
    store(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      failed(false);
    } catch {
      failed(true);
    }
  }
  function change(notes: Selection[], title = list.title) {
    save({
      ...book,
      lists: book.lists.map((v, i) =>
        i === book.index ? { title, notes } : v,
      ),
    });
  }
  function go(i: number) {
    at(i);
    check(null);
  }
  function switchList(next: Book) {
    save(next);
    go(-1);
    set({ step: 0, sign: 0 });
  }
  function move(to: number) {
    const copy = saved.slice();
    copy.splice(to, 0, ...copy.splice(cursor, 1));
    change(copy);
    go(to);
  }
  function label(t: Selection) {
    return display(tone(t).name, s.danish) + (4 + Math.floor(t.step / 7));
  }
  function select(t: Selection) {
    const n = tone(t).n;
    if (n < 0 || n > 24) return;
    set(t);
    void play([n], s.volume);
  }
  function key(n: number) {
    if (practice) {
      check(n);
      void play([n], s.volume);
      return;
    }
    const name = rootName(pitch(n), s.prefer === 2);
    const sign = name.endsWith("♯") ? 1 : name.endsWith("♭") ? -1 : 0;
    select({ step: steps.indexOf(n - sign), sign });
  }
  const note = tone(selected);
  const y = (step: number) => 194 - step * 12;
  return (
    <div className="lists guide">
      <div className="row">
        <button
          onClick={
            practice
              ? () => {
                  set(selected);
                  training(false);
                }
              : back
          }
        >
          <ArrowLeft size={18} />
          {practice ? L("Rediger", "Edit") : L("Tilbage", "Back")}
        </button>
        {!practice && saved.length > 0 && (
          <button
            className="listen"
            onClick={() => {
              go(0);
              training(true);
              window.scrollTo(0, 0);
            }}
          >
            <Music2 size={18} />
            {L("Øv", "Practice")} ({saved.length})
          </button>
        )}
      </div>
      <h1>{practice ? listName(book.index) : L("Nodehjælp", "Note finder")}</h1>
      {!practice && (
        <>
          <div className="tools noteLists">
            <select
              aria-label={L("Nodeliste", "Note list")}
              value={book.index}
              onChange={(e) => switchList({ ...book, index: +e.target.value })}
            >
              {book.lists.map((v, i) => (
                <option key={i} value={i}>
                  {listName(i)} ({v.notes.length})
                </option>
              ))}
            </select>
            <button
              onClick={() =>
                switchList({
                  index: book.lists.length,
                  lists: [...book.lists, { title: "", notes: [] }],
                })
              }
            >
              <Plus size={16} />
              {L("Ny", "New")}
            </button>
            <button
              aria-label={L("Slet nodeliste", "Delete note list")}
              onClick={() => {
                if (
                  !confirm(
                    L("Slet nodelisten", "Delete note list") +
                      " “" +
                      listName(book.index) +
                      "”?",
                  )
                )
                  return;
                const lists = book.lists.filter((_, i) => i !== book.index);
                switchList({
                  index: 0,
                  lists: lists.length ? lists : [{ title: "", notes: [] }],
                });
              }}
            >
              <Trash2 size={17} />
            </button>
          </div>
          <input
            aria-label={L("Navn på nodeliste", "Note list name")}
            value={list.title}
            onChange={(e) => change(saved, e.target.value)}
            placeholder={L("Giv din nodeliste et navn", "Name your note list")}
          />
          <p>
            {L(
              "Tryk på en linje eller et mellemrum i G-nøglen. Se tangenten, og tilføj tonen til din liste.",
              "Tap a line or space on the treble staff. Find the key and add the note to your list.",
            )}
          </p>
        </>
      )}
      <article>
        {practice && (
          <div className="row noteProgress">
            <strong>
              {cursor + 1} / {saved.length}
            </strong>
            <button onClick={() => show(!hint)}>
              {hint
                ? L("Skjul hjælp", "Hide hints")
                : L("Vis hjælp", "Show hints")}
            </button>
          </div>
        )}
        <div className="row">
          <button
            className="listen"
            onClick={() => void play([note.n], s.volume)}
          >
            <Volume2 size={20} />
            <strong>
              {practice && !hint && answer !== note.n
                ? L("Lyt", "Listen")
                : label(selected)}
            </strong>
          </button>
          {practice ? (
            <small role="status">
              {answer === null
                ? L("Find tangenten", "Find the key")
                : answer === note.n
                  ? L("Rigtigt!", "Correct!")
                  : L("Prøv igen", "Try again")}
            </small>
          ) : (
            <div className="tools">
              {[-1, 0, 1].map((sign, i) => (
                <button
                  aria-label={
                    [
                      L("B for", "Flat"),
                      L("Opløsningstegn", "Natural"),
                      L("Kryds", "Sharp"),
                    ][i]
                  }
                  key={sign}
                  disabled={
                    steps[selected.step] + sign < 0 ||
                    steps[selected.step] + sign > 24
                  }
                  aria-pressed={selected.sign === sign}
                  onClick={() => select({ ...selected, sign })}
                >
                  {["♭", "♮", "♯"][i]}
                </button>
              ))}
            </div>
          )}
        </div>
        <svg
          className="treble"
          viewBox="0 0 310 218"
          role={practice ? "img" : "slider"}
          aria-label={L("Node på G-nøglen", "Treble note")}
          aria-valuemin={0}
          aria-valuemax={14}
          aria-valuenow={selected.step}
          aria-valuetext={label(selected)}
          tabIndex={practice ? -1 : 0}
          onKeyDown={(e) => {
            if (practice) return;
            if (["ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              select({
                step: Math.min(
                  14,
                  Math.max(0, selected.step + (e.key === "ArrowUp" ? 1 : -1)),
                ),
                sign: 0,
              });
            }
          }}
          onClick={(e) => {
            if (practice) return;
            const box = e.currentTarget.getBoundingClientRect();
            const step = Math.round(
              (194 - ((e.clientY - box.top) / box.height) * 218) / 12,
            );
            select({ step: Math.min(14, Math.max(0, step)), sign: 0 });
          }}
        >
          {[2, 4, 6, 8, 10].map((i) => (
            <line
              key={i}
              x1={6}
              x2={304}
              y1={y(i)}
              y2={y(i)}
              stroke="currentColor"
            />
          ))}
          {[0, 12, 14].map((i) => (
            <line
              key={i}
              x1={145}
              x2={195}
              y1={y(i)}
              y2={y(i)}
              stroke="currentColor"
              opacity={
                i === 0
                  ? selected.step === 0
                    ? 1
                    : 0.22
                  : selected.step >= i
                    ? 1
                    : 0.22
              }
            />
          ))}
          <text
            x={14}
            y={y(4)}
            fontFamily="Bravura"
            fontSize={96}
            fill="currentColor"
          >
            {"\uE050"}
          </text>
          <g
            transform={"translate(170 " + y(selected.step) + ")"}
            fill="var(--accent)"
          >
            <ellipse rx={16} ry={10} transform="rotate(-20)" />
            {selected.sign !== 0 && (
              <text x={-44} y={10} fontSize={34}>
                {selected.sign < 0 ? "♭" : "♯"}
              </text>
            )}
          </g>
        </svg>
        <Piano
          ns={practice && !hint && answer !== note.n ? [] : [note]}
          labels
          danish={s.danish}
          hit={key}
          fixedStart={0}
        />
        {practice ? (
          <div className="row guideActions">
            <button disabled={cursor === 0} onClick={() => go(cursor - 1)}>
              <ArrowLeft size={16} />
              {L("Forrige", "Previous")}
            </button>
            <button
              className="listen"
              onClick={() => go((cursor + 1) % saved.length)}
            >
              {cursor + 1 === saved.length
                ? L("Start forfra", "Restart")
                : L("Næste", "Next")}
              <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <div className="row guideActions">
            <small>{L("C4 er midter-c", "C4 is middle C")}</small>
            <button
              className="listen"
              onClick={() => {
                change([...saved, selected]);
                go(saved.length);
              }}
            >
              <Plus size={18} />
              {L("Tilføj", "Add")} {label(selected)}
            </button>
          </div>
        )}
      </article>
      {saved.length > 0 && (
        <section>
          <div className="row">
            <h2>{L("Mine toner", "My notes")}</h2>
            {!practice && (
              <button
                onClick={() => {
                  change(saved.slice(0, -1));
                  go(-1);
                }}
              >
                <Undo2 size={16} />
                {L("Fortryd", "Undo")}
              </button>
            )}
          </div>
          <div className="tools history">
            {saved.map((t, i) => (
              <button
                key={i}
                aria-pressed={cursor === i}
                onClick={() => {
                  go(i);
                  if (!practice) select(t);
                }}
              >
                {practice && !hint ? i + 1 : label(t)}
              </button>
            ))}
          </div>
          {!practice && cursor >= 0 && (
            <div className="row editNote">
              <button
                disabled={cursor === 0}
                onClick={() => move(cursor - 1)}
                aria-label={L("Flyt til venstre", "Move left")}
              >
                <ArrowLeft size={18} />
              </button>
              <button
                onClick={() =>
                  change(saved.map((t, i) => (i === cursor ? picked : t)))
                }
              >
                {L("Erstat med", "Replace with")} {label(picked)}
              </button>
              <button
                aria-label={L("Fjern tone", "Remove note")}
                onClick={() => {
                  change(saved.filter((_, i) => i !== cursor));
                  go(-1);
                }}
              >
                <Trash2 size={17} />
              </button>
              <button
                disabled={cursor === saved.length - 1}
                onClick={() => move(cursor + 1)}
                aria-label={L("Flyt til højre", "Move right")}
              >
                <ArrowRight size={18} />
              </button>
            </div>
          )}
        </section>
      )}
      {error && (
        <p role="alert">
          {L("Listen kunne ikke gemmes", "Could not save your list")}
        </p>
      )}
    </div>
  );
}
