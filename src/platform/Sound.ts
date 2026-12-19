import { Effect } from "effect"
import { Command } from "effect/ui"

let audio: AudioContext | undefined

let airhornBuffer: Promise<AudioBuffer | undefined> | undefined
const loadAirhorn = (ctx: AudioContext) =>
  (airhornBuffer ??= fetch(`${import.meta.env.BASE_URL}airhorn.mp3`)
    .then((response) => response.arrayBuffer())
    .then((bytes) => ctx.decodeAudioData(bytes))
    .catch(() => undefined))

const unlock = () => {
  audio ??= new AudioContext()
  if (audio.state !== "running") void audio.resume()
  void loadAirhorn(audio)
}

export const unlockAudio = () => {
  for (const event of ["pointerdown", "keydown"]) {
    document.addEventListener(event, unlock, { capture: true, passive: true })
  }
}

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

let playing: { source: AudioBufferSourceNode; volume: GainNode } | undefined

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

const stopSound = () => {
  if (audio === undefined || playing === undefined) return
  const now = audio.currentTime
  playing.volume.gain.setValueAtTime(playing.volume.gain.value, now)
  playing.volume.gain.linearRampToValueAtTime(0, now + 0.15)
  playing.source.stop(now + 0.15)
  playing = undefined
}

export const Click = Command.make("tools/Click", {}, () =>
  Effect.sync(() => {
    try {
      note(1760, 0.05, "square", 0.08)
    } catch {}
  })
)

export const airhorn = Effect.promise(() => playAirhorn().catch(() => undefined))

export const StopSound = Command.make("tools/StopSound", {}, () => Effect.sync(stopSound))
