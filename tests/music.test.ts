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
