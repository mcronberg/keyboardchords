import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Pause, Play, RotateCcw, Repeat2 } from "lucide-react";
import { chords, notes, display, pitch } from "./music";
import { Piano } from "./Piano";

// Visual cues measured from the Sound recording. Only the recording supplies audio.
// Positions in the two-octave keyboard, transcribed from the recorded takes.
function cue(root: number, symbol: string, block: number[], single: number[]) {
  const formula = chords.find((c) => c.symbol === symbol)!.formula;
  const tones = notes(root, true, formula);
  function key(n: number) {
    const note = tones.find((t) => pitch(t.n) === pitch(n));
    if (!note) throw Error("Invalid keyboard cue");
    return { ...note, n };
  }
  return {
    name: tones[0].name,
    symbol,
    block: block.map(key),
    single: single.map(key),
  };
}
const majorG = cue(7, "", [7, 11, 14], [19, 23, 26, 31]);
const minorC = cue(0, "m", [12, 15, 19], [12, 15, 19, 24]);
const jazzC = cue(0, "maj7", [12, 16, 19, 23], [12, 16, 19, 23]);
const bluesC = cue(0, "7", [12, 16, 19, 22], [0, 4, 7, 10]);
const bluesF = cue(5, "7", [5, 9, 12, 15], [5, 9, 12, 15]);
const bluesG = cue(7, "7", [7, 11, 14, 17], [7, 11, 14, 17]);
const exercises = [
  {
    titles: ["C-dur · 4 takter", "C major · 4 bars"],
    files: ["loop.wav", "major-notes.mp3"],
    bars: [
      cue(0, "", [12, 16, 19], [12, 16, 19, 24]),
      majorG,
      cue(5, "", [5, 9, 12], [17, 21, 24, 29]),
      majorG,
    ],
  },
  {
    titles: ["C-mol · 8 takter", "C minor · 8 bars"],
    files: ["minor-chords.mp3", "minor-notes.mp3"],
    bars: [
      minorC,
      cue(5, "m", [12, 17, 20], [12, 17, 20, 24]),
      cue(10, "", [10, 14, 17], [10, 14, 17, 22]),
      cue(3, "", [15, 19, 22], [10, 15, 19, 22]),
      cue(8, "", [8, 12, 15], [8, 12, 15, 20]),
      cue(5, "m", [5, 8, 12], [5, 8, 12, 17]),
      cue(7, "", [7, 11, 14], [7, 11, 14, 19]),
      minorC,
    ],
  },
  {
    titles: ["Pop · I–V–vi–IV", "Pop · I–V–vi–IV"],
    files: ["pop-chords.mp3", "pop-notes.mp3"],
    bars: [
      cue(0, "", [12, 16, 19], [12, 16, 19, 24]),
      cue(7, "", [11, 14, 19], [7, 11, 14, 19]),
      cue(9, "m", [9, 12, 16], [9, 12, 16, 21]),
      cue(5, "", [9, 12, 17], [5, 9, 12, 17]),
    ],
  },
  {
    titles: ["Jazz · ii–V–I", "Jazz · ii–V–I"],
    files: ["jazz-chords.mp3", "jazz-notes.mp3"],
    bars: [
      cue(2, "m7", [14, 17, 21, 24], [14, 17, 21, 24]),
      cue(7, "7", [7, 11, 14, 17], [14, 17, 19, 23]),
      jazzC,
      jazzC,
    ],
  },
  {
    titles: ["Blues · 12 takter", "Blues · 12 bars"],
    files: ["blues-chords.mp3", "blues-notes.mp3"],
    bars: [
      bluesC,
      bluesC,
      bluesC,
      bluesC,
      bluesF,
      bluesF,
      bluesC,
      bluesC,
      bluesG,
      bluesF,
      bluesC,
      bluesG,
    ],
  },
];
const beatLength = 0.75;
export function Listen({
  da,
  s,
  back,
}: {
  da: boolean;
  s: { volume: number; danish: boolean; multi: boolean };
  back: () => void;
}) {
  const L = (a: string, b: string) => (da ? a : b);
  const player = useRef<HTMLAudioElement>(null);
  const [exercise, choose] = useState(0);
  const [single, split] = useState(false);
  const { bars, files } = exercises[exercise];
  const urls = useRef(new Map<string, string>());
  const [loaded, refresh] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [error, fail] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, tick] = useState(0);
  const [bpm, speed] = useState(80);
  useEffect(() => {
    const audio = player.current!;
    // Load the full cached file so media range requests also work offline.
    const abort = new AbortController();
    const cache = urls.current;
    for (const file of exercises.flatMap((e) => e.files)) {
      fetch(import.meta.env.BASE_URL + file, { signal: abort.signal })
        .then((r) => {
          if (!r.ok) throw Error();
          return r.blob();
        })
        .then((blob) => {
          if (abort.signal.aborted) return;
          const url = URL.createObjectURL(blob);
          cache.set(file, url);
          if (file === exercises[0].files[0] && !audio.src) audio.src = url;
          refresh([...cache.keys()]);
        })
        .catch(() => {
          if (!abort.signal.aborted && file === exercises[0].files[0])
            fail(true);
        });
    }
    return () => {
      abort.abort();
      audio.pause();
      audio.removeAttribute("src");
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);
  useEffect(() => {
    player.current!.volume =
      (s.volume / 100) * (single && !exercise ? 0.55 : 1);
  }, [s.volume, single, exercise]);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    function update() {
      tick(player.current!.currentTime);
      id = requestAnimationFrame(update);
    }
    update();
    return () => cancelAnimationFrame(id);
  }, [playing]);
  function seek(t: number) {
    if (ready) player.current!.currentTime = t;
    tick(t);
  }
  function switchTake(next: number, one: boolean) {
    const url = urls.current.get(exercises[next].files[+one]);
    if (!url || (next === exercise && one === single)) return;
    const audio = player.current!;
    const resume = !audio.paused;
    const start =
      next === exercise
        ? Math.floor(audio.currentTime / (4 * beatLength)) * 4 * beatLength
        : 0;
    audio.pause();
    setReady(false);
    fail(false);
    setPlaying(false);
    choose(next);
    split(one);
    tick(start);
    audio.src = url;
    audio.currentTime = start;
    audio.preservesPitch = true;
    audio.playbackRate = bpm / 80;
    if (resume)
      void audio.play().catch((e) => {
        if (e.name !== "AbortError") fail(true);
      });
  }
  const beat = Math.floor(time / beatLength) % (bars.length * 4);
  const index = Math.floor(beat / 4);
  const current = bars[index];
  const keys = single ? current.single : current.block;
  const down = playing && time % beatLength < (single ? 0.65 : 0.405);
  const title = L("Spil med", "Play along");
  return (
    <div className="jam">
      <button onClick={back}>
        <ArrowLeft size={18} />
        {L("Tilbage", "Back")}
      </button>
      <h1>{title}</h1>
      <div className="row exercise">
        <label>
          {L("Øvelse", "Exercise")}
          <select
            value={exercise}
            onChange={(e) => switchTake(+e.target.value, single)}
          >
            {exercises.map((item, i) => (
              <option
                key={i}
                value={i}
                disabled={!loaded.includes(item.files[+single])}
              >
                {item.titles[+!da]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="modes">
        {[
          L("Hele akkorder", "Full chords"),
          L("Én tone ad gangen", "One note at a time"),
        ].map((text, i) => (
          <button
            key={i}
            aria-pressed={i === +single}
            disabled={!loaded.includes(files[i])}
            onClick={() => switchTake(exercise, !!i)}
          >
            {text}
          </button>
        ))}
      </div>
      <p>
        {single
          ? L(
              "Spil én tangent på hvert slag. Følg farven.",
              "Play one key per beat. Follow the color.",
            )
          : L(
              "Tryk på alle de farvede tangenter samtidig på hvert slag.",
              "Press all the colored keys together on each beat.",
            )}
      </p>
      <audio
        loop
        ref={player}
        onCanPlay={() => setReady(true)}
        onError={() => fail(true)}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <article>
        <div className="barstrip">
          {bars.map((bar, i) => (
            <button
              key={i}
              aria-current={index === i ? "step" : undefined}
              disabled={!ready}
              onClick={() => seek(i * 4 * beatLength)}
            >
              {display(bar.name, s.danish) + bar.symbol}
              <span
                style={{
                  width:
                    (index === i ? ((time / beatLength) % 4) * 25 : 0) + "%",
                }}
              />
            </button>
          ))}
        </div>
        <div className="row now">
          <div>
            <h2>
              {display(current.name, s.danish) +
                (current.symbol === "m"
                  ? L("-mol", " minor")
                  : current.symbol || L("-dur", " major"))}
            </h2>
            <small>
              {keys.map((k, i) => (
                <span
                  className={single && i === beat % 4 ? "sounding" : ""}
                  key={i}
                >
                  {display(k.name, s.danish)}{" "}
                </span>
              ))}
            </small>
          </div>
          <div className="pulse">
            {[1, 2, 3, 4].map((n) => (
              <b className={beat % 4 === n - 1 ? "lit" : ""} key={n}>
                {n}
              </b>
            ))}
          </div>
        </div>
        <div className={down ? "strike" : "rest"}>
          <Piano
            ns={single ? [keys[beat % 4]] : keys}
            fixedStart={single && !exercise ? 12 : 0}
            labels
            multi={s.multi}
            danish={s.danish}
          />
        </div>
        <div className="row">
          <button
            disabled={!ready}
            aria-label={L("Forfra", "Restart")}
            onClick={() => seek(0)}
          >
            <RotateCcw size={20} />
          </button>
          <button
            className="startLoop"
            disabled={!ready || error}
            onClick={() => {
              const audio = player.current!;
              if (!audio.paused) audio.pause();
              else {
                audio.preservesPitch = true;
                audio.playbackRate = bpm / 80;
                void audio.play().catch(() => fail(true));
              }
            }}
          >
            {playing ? <Pause /> : <Play />}
            {playing ? "Pause" : L("Afspil", "Play")}
          </button>
          <select
            aria-label="Tempo"
            value={bpm}
            onChange={(e) => {
              speed(+e.target.value);
              player.current!.playbackRate = +e.target.value / 80;
            }}
          >
            {[60, 70, 80, 100, 120].map((n) => (
              <option key={n} value={n}>
                {n} bpm
              </option>
            ))}
          </select>
        </div>
        <small className="repeat">
          <Repeat2 size={17} />
          {L(
            "Gentager, indtil du trykker pause",
            "Repeats until you press pause",
          )}
        </small>
        {error && (
          <p role="alert">
            {L(
              "Lyden kunne ikke indlæses. Prøv at åbne siden igen.",
              "Could not load audio. Try reopening this page.",
            )}
          </p>
        )}
        {!s.volume && (
          <p>
            {L(
              "Skru op under Indstillinger.",
              "Turn up the volume in Settings.",
            )}
          </p>
        )}
      </article>
    </div>
  );
}
