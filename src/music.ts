export const roots = [
  "c",
  "c-sharp",
  "d",
  "d-sharp",
  "e",
  "f",
  "f-sharp",
  "g",
  "g-sharp",
  "a",
  "a-sharp",
  "b",
];
const natural = [0, 2, 4, 5, 7, 9, 11];
const letters = "CDEFGAB";
export const pitch = (n: number) => ((n % 12) + 12) % 12;
export const white = (n: number) => natural.includes(pitch(n));
export function display(s: string, danish: boolean) {
  return danish ? (s === "B♭" ? "B" : s.replace(/^B/, "H")) : s;
}
export function rootName(n: number, flat = false) {
  const i = natural.indexOf(n);
  return i >= 0
    ? letters[i]
    : flat
      ? letters[natural.indexOf(n + 1)] + "♭"
      : letters[natural.indexOf(n - 1)] + "♯";
}
export const groups = [
  ["Grundakkorder", "Basic chords"],
  ["Sus og tilføjede toner", "Suspended and added notes"],
  ["Sekstakkorder", "Sixth chords"],
  ["Septimakkorder", "Seventh chords"],
  ["Udvidede akkorder", "Extended chords"],
  ["Altererede akkorder", "Altered chords"],
];
const definitions: [number, string, string, string, string, string, string?][] =
  [
    [0, "major", "", "Dur", "Major", "1 3 5", "maj"],
    [0, "minor", "m", "Mol", "Minor", "1 b3 5", "min"],
    [0, "dim", "dim", "Formindsket", "Diminished", "1 b3 b5", "°"],
    [0, "aug", "aug", "Forstørret", "Augmented", "1 3 #5", "+"],
    [1, "sus2", "sus2", "Sus2", "Suspended second", "1 2 5"],
    [1, "sus4", "sus4", "Sus4", "Suspended fourth", "1 4 5", "sus"],
    [
      1,
      "add9",
      "add9",
      "Dur med tilføjet none",
      "Added ninth",
      "1 2 3 5",
      "add2",
    ],
    [
      1,
      "madd9",
      "madd9",
      "Mol med tilføjet none",
      "Minor added ninth",
      "1 2 b3 5",
      "madd2",
    ],
    [2, "6", "6", "Dursekst", "Major sixth", "1 3 5 6"],
    [2, "m6", "m6", "Molsekst", "Minor sixth", "1 b3 5 6"],
    [2, "6-9", "6/9", "Sekst og none", "Sixth ninth", "1 3 5 6 9", "69"],
    [3, "7", "7", "Dominantseptim", "Dominant seventh", "1 3 5 b7"],
    [
      3,
      "maj7",
      "maj7",
      "Dur med stor septim",
      "Major seventh",
      "1 3 5 7",
      "Δ7",
    ],
    [3, "m7", "m7", "Molseptim", "Minor seventh", "1 b3 5 b7", "min7"],
    [
      3,
      "mmaj7",
      "mMaj7",
      "Mol med stor septim",
      "Minor major seventh",
      "1 b3 5 7",
    ],
    [
      3,
      "dim7",
      "dim7",
      "Formindsket septim",
      "Diminished seventh",
      "1 b3 b5 bb7",
      "°7",
    ],
    [
      3,
      "m7b5",
      "m7♭5",
      "Halvformindsket",
      "Half diminished",
      "1 b3 b5 b7",
      "ø7",
    ],
    [
      3,
      "7sus4",
      "7sus4",
      "Septim med kvart",
      "Seventh suspended fourth",
      "1 4 5 b7",
      "7sus",
    ],
    [
      3,
      "aug7",
      "aug7",
      "Forstørret med septim",
      "Augmented seventh",
      "1 3 #5 b7",
      "7#5",
    ],
    [4, "9", "9", "Dominantnone", "Dominant ninth", "1 3 5 b7 9"],
    [4, "maj9", "maj9", "Durmaj9", "Major ninth", "1 3 5 7 9"],
    [4, "m9", "m9", "Molnone", "Minor ninth", "1 b3 5 b7 9"],
    [4, "11", "11", "Dominantundecim", "Dominant eleventh", "1 3 5 b7 9 11"],
    [4, "m11", "m11", "Molundecim", "Minor eleventh", "1 b3 5 b7 9 11"],
    [
      4,
      "13",
      "13",
      "Dominanttredecim",
      "Dominant thirteenth",
      "1 3 5 b7 9 11 13",
    ],
    [4, "maj13", "maj13", "Durmaj13", "Major thirteenth", "1 3 5 7 9 11 13"],
    [4, "m13", "m13", "Moltredecim", "Minor thirteenth", "1 b3 5 b7 9 11 13"],
    [
      5,
      "7b5",
      "7♭5",
      "Septim med sænket kvint",
      "Seventh flat fifth",
      "1 3 b5 b7",
    ],
    [
      5,
      "7b9",
      "7♭9",
      "Septim med lille none",
      "Seventh flat ninth",
      "1 3 5 b7 b9",
    ],
    [
      5,
      "7sharp9",
      "7♯9",
      "Septim med hævet none",
      "Seventh sharp ninth",
      "1 3 5 b7 #9",
    ],
  ];
export const chords = definitions.map(
  ([group, id, symbol, da, en, formula, alias]) => ({
    group,
    id,
    symbol,
    names: [da, en],
    formula: formula.split(" "),
    alias,
  }),
);
export function notes(root: number, flat: boolean, formula: string[]) {
  const base = letters.indexOf(rootName(root, flat)[0]);
  return formula
    .map((degree) => {
      const d = Number(degree.match(/\d+/)![0]) - 1;
      const offset =
        natural[d % 7] +
        (degree.includes("#") ? 1 : -degree.replace(/\d/g, "").length);
      const i = (base + d) % 7;
      const diff = pitch(root + offset - natural[i] + 6) - 6;
      return {
        n: root + pitch(offset),
        name: letters[i] + (diff < 0 ? "♭" : "♯").repeat(Math.abs(diff)),
        degree: degree.replaceAll("b", "♭").replace("#", "♯"),
      };
    })
    .sort((a, b) => a.n - b.n);
}
export type Note = ReturnType<typeof notes>[number];
export function invert(ns: Note[], i: number) {
  return [
    ...ns.slice(i),
    ...ns.slice(0, i).map((t) => ({ ...t, n: t.n + 12 })),
  ];
}
export function route(da: boolean, r = -1, id = "") {
  return (
    "/KeyboardChords/" +
    (da ? "da/" : "en/") +
    (r < 0
      ? ""
      : (da ? "akkorder/" : "chords/") + roots[r] + "/" + (id ? id + "/" : ""))
  );
}
