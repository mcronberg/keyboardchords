import { useEffect, useRef } from "react";
import { white, display, type Note } from "./music";
let ctx: AudioContext | undefined;
export function play(ns: number[], volume: number) {
  if (!volume) return;
  const ac = (ctx ??= new AudioContext());
  void ac.resume();
  const t = ac.currentTime;
  for (const n of ns) {
    const hz = 440 * 2 ** ((n - 9) / 12);
    for (const [factor, level] of [
      [1, 1],
      [2, 0.45],
      [3, 0.19],
      [4, 0.09],
      [5, 0.06],
      [6, 0.02],
    ]) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.value = hz * factor;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(
        (0.0017 * volume * level) / Math.sqrt(ns.length),
        t + 0.009,
      );
      g.gain.exponentialRampToValueAtTime(0.00001, t + 2.6 / Math.sqrt(factor));
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 2.65);
    }
  }
}
const colors = [
  "#27c3a2",
  "#8892ef",
  "#ffac54",
  "#8497ee",
  "#50a5ff",
  "#b68ce9",
  "#e778ac",
];
export function Piano({
  ns,
  labels = false,
  danish = false,
  multi = false,
  hit,
  active = [],
}: {
  ns: Note[];
  labels?: boolean;
  danish?: boolean;
  multi?: boolean;
  hit?: (n: number) => void;
  active?: number[];
}) {
  const start = hit ? Math.floor(ns[0].n / 12) * 12 : 0;
  const count = hit ? 15 : ns.at(-1)!.n >= 13 ? 15 : 8;
  let x = 0;
  const keys = Array.from({ length: count === 8 ? 13 : 25 }, (_, i) => {
    const n = start + i,
      w = white(n),
      left = w ? x : x - 6.5;
    if (w) x += 20;
    return { n, w, left };
  }).sort((a, b) => Number(b.w) - Number(a.w));
  return (
    <svg className="piano" viewBox={"0 0 " + x + " 78"}>
      {keys.map(({ n, w, left }) => {
        const note = ns.find((a) => a.n === n);
        const fill = note
          ? colors[
              multi ? (parseInt(note.degree.replace(/\D/g, "")) - 1) % 7 : 0
            ]
          : w
            ? "var(--ivory)"
            : "#192944";
        const name = note ? display(note.name, danish) : "";
        return (
          <g
            key={n}
            onClick={hit ? () => hit(n) : undefined}
            className={active.includes(n) ? "pressed" : ""}
          >
            <rect
              x={left + 0.6}
              y="1"
              width={w ? 18.8 : 11.8}
              height={w ? 76 : 46}
              rx="2.1"
              fill={fill}
              stroke={w ? "var(--line)" : "#132443"}
              strokeWidth=".85"
            />
            {note && labels && (
              <text
                x={left + (w ? 10 : 6.5)}
                y={w ? 69 : 40}
                fontSize={name.length > 2 ? 6 : w ? 10 : 8}
                fill="#102037"
                fontWeight="800"
                textAnchor="middle"
              >
                {name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
export function Staff({ ns }: { ns: Note[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    async function render() {
      const { Renderer, Stave, StaveNote, Accidental, Formatter } =
        await import("vexflow/bravura");
      await document.fonts.ready;
      if (cancelled || !ref.current) return;
      const el = ref.current;
      el.replaceChildren();
      const renderer = new Renderer(el, Renderer.Backends.SVG);
      renderer.resize(370, 151);
      el.querySelector("svg")!.setAttribute("viewBox", "0 0 370 151");
      const context = renderer.getContext();
      for (const [i, clef] of ["treble", "bass"].entries()) {
        const stave = new Stave(185 * i + 4, 29, 176)
          .addClef(clef)
          .setContext(context);
        stave.draw();
        const shift = ns[0].n >= 12 ? 1 : 0;
        const keys = ns.map(({ name, n }) => {
          const acc = name.slice(1).replaceAll("♯", "#").replaceAll("♭", "b");
          const octave =
            4 -
            i * 2 -
            shift +
            Math.floor(
              (n - (acc.includes("#") ? acc.length : -acc.length)) / 12,
            );
          return name[0].toLowerCase() + acc + "/" + octave;
        });
        const chord = new StaveNote({ clef, keys, duration: "w" });
        keys.forEach((key, j) => {
          const a = key.split("/")[0].slice(1);
          if (a) chord.addModifier(new Accidental(a), j);
        });
        Formatter.FormatAndDraw(context, stave, [chord]);
      }
    }
    void render();
    return () => {
      cancelled = true;
    };
  }, [JSON.stringify(ns)]);
  return <div className="staff" ref={ref} />;
}
