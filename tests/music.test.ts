import { test } from "node:test";
import assert from "node:assert/strict";
import { notes, chords, roots, invert, pitch } from "../src/music.ts";
test("Reference chords", () => {
  for (const [id, expected] of Object.entries({
    major: "C E G",
    minor: "C E♭ G",
    dim: "C E♭ G♭",
    aug: "C E G♯",
    sus2: "C D G",
    sus4: "C F G",
    "6": "C E G A",
    add9: "C D E G",
    maj7: "C E G B",
    dim7: "C E♭ G♭ B♭♭",
  }))
    assert.equal(
      notes(0, false, chords.find((c) => c.id === id)!.formula)
        .map((n) => n.name)
        .join(" "),
      expected,
    );
});
test("Every inversion preserves distinct pitches in ascending order", () => {
  for (const r of roots.keys())
    for (const c of chords)
      for (const flat of [true, false]) {
        const ns = notes(r, flat, c.formula);
        assert.equal(ns[0].n, r);
        for (const i of ns.keys()) {
          const inv = invert(ns, i);
          assert.equal(inv[0], ns[i]);
          assert.ok(inv.every((n, j) => j === 0 || n.n > inv[j - 1].n));
          assert.deepEqual(
            inv.map((n) => pitch(n.n)).sort(),
            ns.map((n) => pitch(n.n)).sort(),
          );
        }
      }
});
import { parseChord, voice } from "../src/sequence.ts";
test("Slash bass notes, inversions, symbols and transposition", () => {
  for (const [token, expected] of Object.entries({
    "C/e": "E G C",
    "F/eb": "E♭ F A C",
    "B♭/d": "D F B♭",
    "C7/e": "E G B♭ C",
    "F/c": "C F A",
    "F/a": "A C F",
    "F♯m": "F♯ A C♯",
    "C6/9": "C D E G A",
  })) {
    assert.equal(
      voice(parseChord(token)!)
        .ns.map((n) => n.name)
        .join(" "),
      expected,
    );
  }
  assert.equal(voice(parseChord("B", true)!).title, "B♭");
  assert.equal(voice(parseChord("H", true)!).title, "B");
  assert.equal(voice(parseChord("F/A")!, false, 2).title, "G/B");
  assert.equal(parseChord("x"), undefined);
  for (const chord of chords) {
    const item = parseChord("C" + chord.symbol);
    assert.equal(item?.id, chord.id);
  }
});
import { exportSheet, parseInput } from "../src/sequence.ts";
test("Legacy clipboard headers preserve title and international B", () => {
  const input = parseInput("Keyboard Chords | Test\nB", true);
  assert.equal(input.title, "Test");
  assert.equal(input.parsed[0]?.root, 11);
});
test("Clipboard import preserves displayed notes regardless of B/H settings", () => {
  for (const shift of [0, 2, -3]) {
    const entries = ["B", "Bb", "B", "C/E", "F/Eb", "C6/9", "Cdim7/Bbb"].map(
      (t) => parseChord(t)!,
    );
    const input = parseInput(
      exportSheet({ entries, shift, title: "Test" }),
      true,
    );
    assert.equal(input.title, "Test");
    assert.equal(input.bad, -1);
    assert.deepEqual(
      input.parsed.map((e) => voice(e!).title),
      entries.map((e) => voice(e, false, shift).title),
    );
  }
});
