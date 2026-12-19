import { Effect } from "effect"
import { Command } from "effect/ui"

// The app's sounds, played with the Web Audio API: a short click made in
// code, and an air horn from a recording (public/airhorn.mp3, "DJ Airhorn
// Sound" by freesound_community, from freesound.org).
//
// Browsers (iPhones most strictly) only let a page start sound in response
// to a tap. So `unlockAudio` listens for taps and key presses, and makes
// sure the AudioContext exists and is running. Sounds played later, like the
// air horn when a countdown ends, are then allowed.

let audio: AudioContext | undefined

// The air horn, decoded once and kept, so it plays instantly.
let airhornBuffer: Promise<AudioBuffer | undefined> | undefined
const loadAirhorn = (ctx: AudioContext) =>
  (airhornBuffer ??= fetch(`${import.meta.env.BASE_URL}airhorn.mp3`)
    .then((response) => response.arrayBuffer())
    .then((bytes) => ctx.decodeAudioData(bytes))
    .catch(() => undefined))

const unlock = () => {
  audio ??= new AudioContext()
  // iOS can suspend it again, e.g. after a phone call; every tap resumes it.
  if (audio.state !== "running") void audio.resume()
  void loadAirhorn(audio)
}

// Call once at startup (main.ts).
export const unlockAudio = () => {
  for (const event of ["pointerdown", "keydown"]) {
    document.addEventListener(event, unlock, { capture: true, passive: true })
  }
}

// One note: a tone that fades in and out quickly, so it doesn't click.
const note = (frequency: number, duration: number, type: OscillatorType, volume: number) => {
  if (audio === undefined) return
  const start = audio.currentTime
  const tone = audio.createOscillator()
  const gain = audio.createGain()
  tone.type = type
  tone.frequency.value = frequency
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  tone.connect(gain).connect(audio.destination)
  tone.start(start)
  tone.stop(start + duration + 0.05)
}

// The air horn that's playing, kept so `stopSound` can fade it out early.
let playing: { source: AudioBufferSourceNode; volume: GainNode } | undefined

// Plays the air horn; resolves when it has finished or was stopped.
const playAirhorn = async (): Promise<void> => {
  if (audio === undefined) return
  const buffer = await loadAirhorn(audio)
  if (buffer === undefined) return
  const source = audio.createBufferSource()
  const volume = audio.createGain()
  source.buffer = buffer
  source.connect(volume).connect(audio.destination)
  playing = { source, volume }
  const ended = new Promise<void>((resolve) => source.addEventListener("ended", () => resolve()))
  source.start()
  await ended
  if (playing?.source === source) playing = undefined
}

// Fade out quickly (a hard cut would click), then stop.
const stopSound = () => {
  if (audio === undefined || playing === undefined) return
  const now = audio.currentTime
  playing.volume.gain.setValueAtTime(playing.volume.gain.value, now)
  playing.volume.gain.linearRampToValueAtTime(0, now + 0.15)
  playing.source.stop(now + 0.15)
  playing = undefined
}

// Playing a sound is a side effect, so components ask for it with Commands.

// Start and Stop: a short, high blip.
// `$.run(Click.make().pipe(Command.asNoop))`
export const Click = Command.make("tools/Click", {}, () =>
  Effect.sync(() => {
    try {
      note(1760, 0.05, "square", 0.08)
    } catch {
      // No sound available.
    }
  })
)

// The air horn, as an Effect that finishes when the horn has stopped (played
// out or stopped early). The timer's Alarm Command runs it, so it can show
// "Stop" until then.
export const airhorn = Effect.promise(() => playAirhorn().catch(() => undefined))

export const StopSound = Command.make("tools/StopSound", {}, () => Effect.sync(stopSound))
