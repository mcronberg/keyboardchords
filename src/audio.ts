// Isolated Kawai grand samples from VCSL (CC0), named by MIDI pitch.
const pitches = [48, 52, 56, 60, 64, 68, 72, 76, 80, 84, 87, 90, 93, 96];
let context: AudioContext | undefined;
const buffers = new Map<number, Promise<AudioBuffer>>();
let last: GainNode | undefined;
let request = 0;
function sample(ac: AudioContext, key: number) {
  const cached = buffers.get(key);
  if (cached) return cached;
  const load = fetch(import.meta.env.BASE_URL + "piano/" + key + ".mp3")
    .then((response) => {
      if (!response.ok) throw Error("Missing piano sample " + key);
      return response.arrayBuffer();
    })
    .then((bytes) => ac.decodeAudioData(bytes))
    .catch((error) => {
      buffers.delete(key);
      throw error;
    });
  buffers.set(key, load);
  return load;
}
export async function play(ns: number[], volume: number) {
  const id = ++request;
  if (!volume) return;
  const ac = (context ??= new AudioContext());
  const resume = ac.resume();
  const tones = await Promise.all(
    ns.map(async (n) => {
      const midi = n + 60;
      const key = pitches.reduce((a, b) =>
        Math.abs(midi - a) <= Math.abs(midi - b) ? a : b,
      );
      return { buffer: await sample(ac, key), rate: 2 ** ((midi - key) / 12) };
    }),
  );
  await resume;
  if (id !== request) return;
  const now = ac.currentTime;
  last?.gain.setTargetAtTime(0, now, 0.07);
  const group = ac.createGain();
  group.gain.value = volume / 65 / Math.sqrt(tones.length);
  group.connect(ac.destination);
  last = group;
  for (const { buffer, rate } of tones) {
    const source = ac.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(group);
    source.start(now + 0.005);
  }
}
