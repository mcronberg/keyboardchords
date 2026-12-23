import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Undo2, Volume2 } from "lucide-react";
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
const storage = "kc-noteguide";
function load(): Selection[] {
  try {
    return JSON.parse(localStorage.getItem(storage)!) ?? [];
  } catch {
    return [];
  }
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
  const [selected, set] = useState<Selection>({ step: 0, sign: 0 });
  const [saved, store] = useState(load);
  const [error, failed] = useState(false);
  useEffect(() => {
    void import("vexflow/bravura");
  }, []);
  function change(list: Selection[]) {
    store(list);
    try {
      localStorage.setItem(storage, JSON.stringify(list));
      failed(false);
    } catch {
      failed(true);
    }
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
    const name = rootName(pitch(n), s.prefer === 2);
    const sign = name.endsWith("♯") ? 1 : name.endsWith("♭") ? -1 : 0;
    select({ step: steps.indexOf(n - sign), sign });
  }
  const note = tone(selected);
  const y = (step: number) => 194 - step * 12;
  return (
    <div className="lists guide">
      <button onClick={back}>
        <ArrowLeft size={18} />
        {L("Tilbage", "Back")}
      </button>
      <h1>{L("Nodehjælp", "Note finder")}</h1>
      <p>
        {L(
          "Tryk på en linje eller et mellemrum i G-nøglen. Se tangenten, og tilføj tonen til din liste.",
          "Tap a line or space on the treble staff. Find the key and add the note to your list.",
        )}
      </p>
      <article>
        <div className="row">
          <button className="listen" onClick={() => select(selected)}>
            <Volume2 size={20} />
            <strong>{label(selected)}</strong>
          </button>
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
        </div>
        <svg
          className="treble"
          viewBox="0 0 310 218"
          role="slider"
          aria-label={L("Node på G-nøglen", "Treble note")}
          aria-valuemin={0}
          aria-valuemax={14}
          aria-valuenow={selected.step}
          aria-valuetext={label(selected)}
          tabIndex={0}
          onKeyDown={(e) => {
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
        <Piano ns={[note]} labels danish={s.danish} hit={key} fixedStart={0} />
        <div className="row guideActions">
          <small>{L("C4 er midter-c", "C4 is middle C")}</small>
          <button
            className="listen"
            onClick={() => change([...saved, selected])}
          >
            <Plus size={18} />
            {L("Tilføj", "Add")} {label(selected)}
          </button>
        </div>
      </article>
      {saved.length > 0 && (
        <section>
          <div className="row">
            <h2>{L("Mine toner", "My notes")}</h2>
            <button onClick={() => change(saved.slice(0, -1))}>
              <Undo2 size={16} />
              {L("Fortryd", "Undo")}
            </button>
          </div>
          <div className="tools history">
            {saved.map((t, i) => (
              <button key={i} onClick={() => select(t)}>
                {label(t)}
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              if (confirm(L("Ryd alle toner?", "Clear all notes?"))) change([]);
            }}
          >
            {L("Ryd liste", "Clear list")}
          </button>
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
