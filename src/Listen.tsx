import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Pause, Play, RotateCcw, Repeat2 } from "lucide-react";
import { notes, display } from "./music";
import { Piano } from "./Piano";

// Visual cues measured from the Sound recording. Only the recording supplies audio.
const bars = [0, 7, 5, 7].map((root) => {
  const keys = notes(root, false, ["1", "3", "5"]).map((t) => ({
    ...t,
    n: t.n + (root ? 0 : 12),
  }));
  return { keys, name: keys[0].name };
});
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
  const [ready, setReady] = useState(false);
  const [error, fail] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, tick] = useState(0);
  const [bpm, speed] = useState(80);
  useEffect(() => {
    const audio = player.current!;
    // Load the full cached file so media range requests also work offline.
    const abort = new AbortController();
    let url = "";
    fetch(import.meta.env.BASE_URL + "loop.wav", { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.blob();
      })
      .then((blob) => {
        if (abort.signal.aborted) return;
        url = URL.createObjectURL(blob);
        audio.src = url;
      })
      .catch(() => {
        if (!abort.signal.aborted) fail(true);
      });
    return () => {
      abort.abort();
      audio.pause();
      audio.removeAttribute("src");
      if (url) URL.revokeObjectURL(url);
    };
  }, []);
  useEffect(() => {
    player.current!.volume = s.volume / 100;
  }, [s.volume]);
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
  const beat = Math.floor(time / beatLength) % 16;
  const index = Math.floor(beat / 4);
  const current = bars[index];
  const down = playing && time % beatLength < 0.405;
  const title = L("Spil med", "Play along");
  return (
    <div className="jam">
      <button onClick={back}>
        <ArrowLeft size={18} />
        {L("Tilbage", "Back")}
      </button>
      <h1>{title}</h1>
      <p>
        {L(
          "Lyt først. Spil så med på de farvede tangenter. Hver akkord får fire slag.",
          "Listen first. Then play the colored keys. Each chord gets four beats.",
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
              {bar.name}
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
            <h2>{current.name + L("-dur", " major")}</h2>
            <small>
              {current.keys.map((k) => display(k.name, s.danish)).join(" · ")}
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
            ns={current.keys}
            fixedStart={0}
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
            {[60, 70, 80].map((n) => (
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
