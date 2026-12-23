import { notes, chords, display, invert, pitch, rootName } from "./music.ts";
export type Entry = { root: number; flat: boolean; id: string; bass?: number };
// The header distinguishes international B from Danish B across devices.
import { brand } from "./brand.ts";
const marker = brand + " | ";
export function exportSheet(sheet: {
  entries: Entry[];
  shift: number;
  title: string;
}) {
  return (
    marker +
    (sheet.title.trim() || "—") +
    "\n" +
    sheet.entries.map((item) => voice(item, false, sheet.shift).title).join(" ")
  );
}
export function parseInput(text: string, danish: boolean) {
  const lines = text.trim().split(/\r?\n/);
  const prefix = [marker, "Keyboard Chords | "].find((s) => lines[0].startsWith(s));
  const shared = !!prefix;
  const title = prefix ? lines.shift()!.slice(prefix.length).trim() : "";
  const tokens = lines
    .join(" ")
    .split(/[\s,;|]+/)
    .filter(Boolean);
  const parsed = tokens.map((t) => parseChord(t, !shared && danish));
  return {
    tokens,
    parsed,
    shared,
    title: title === "—" ? "" : title,
    bad: parsed.findIndex((t) => !t),
  };
}
function readPitch(s: string, danish: boolean) {
  const letter = s[0].toUpperCase();
  const value = "C D EF G A B".indexOf(letter === "H" ? "B" : letter);
  if (value < 0) return -1;
  if (danish && letter === "B" && s.length === 1) return 10;
  return pitch(
    value + [...s.slice(1)].reduce((sum, c) => sum + (c === "#" ? 1 : -1), 0),
  );
}
export function parseChord(raw: string, danish = false): Entry | undefined {
  const token = raw
    .replaceAll("♯", "#")
    .replaceAll("♭", "b")
    .replace(/[()]/g, "");
  const m = token.match(
    /^([A-GHa-gh][b#]?)([^/]*?(?:6\/9)?)(?:\/([A-GHa-gh][b#]{0,2}))?$/,
  );
  if (!m) return;
  const suffix = m[2].replace(/^M(?=7|9|13|$)/, "maj").toLowerCase();
  const item = chords.find((c) =>
    [c.symbol.replaceAll("♯", "#").replaceAll("♭", "b"), c.alias].some(
      (v) => v?.toLowerCase() === suffix,
    ),
  );
  if (!item) return;
  const root = readPitch(m[1], danish);
  const bass = m[3] ? readPitch(m[3], danish) : undefined;
  return {
    root,
    flat: m[1].endsWith("b") || (danish && root === 10 && m[1].length === 1),
    id: item.id,
    bass,
  };
}
export function voice(entry: Entry, danish = false, shift = 0) {
  const root = pitch(entry.root + shift);
  const flat = shift % 12 === 0 ? entry.flat : [1, 3, 8, 10].includes(root);
  const chord = chords.find((c) => c.id === entry.id)!;
  const base = notes(root, flat, chord.formula);
  const bass = entry.bass === undefined ? root : pitch(entry.bass + shift);
  const i = base.findIndex((n) => pitch(n.n) === bass);
  const name = rootName(bass, [1, 3, 8, 10].includes(bass));
  const ns =
    i >= 0
      ? invert(base, i)
      : [{ n: root - pitch(root - bass), name, degree: "bass" }, ...base];
  const title =
    display(rootName(root, flat), danish) +
    chord.symbol +
    (bass === root ? "" : "/" + display(ns[0].name, danish));
  return { ns, title, base };
}
