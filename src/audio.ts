import type { Event } from './patterns'
let ctx: AudioContext, main: GainNode, track: GainNode | undefined
let timer = 0,
  frame = 0
function context() {
  if (!ctx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext
    if (!AC) throw Error('此浏览器不支持音频，可继续看琴键练习')
    ctx = new AC()
    main = ctx.createGain()
    main.gain.value = 0.6
    const comp = ctx.createDynamicsCompressor()
    main.connect(comp).connect(ctx.destination)
  }
  if (ctx.state !== 'running') void ctx.resume()
  return ctx
}
function sound(bus: GainNode, m: number, t: number, d: number, instrument: number, gain = 1) {
  const freq = 440 * 2 ** ((m - 69) / 12)
  const levels = [
    [1, 0.35, 0.16, 0.055, 0.018],
    [1, 0.13, 0.24, 0.03],
    [0.8, 0.52, 0.17, 0.26],
    [0.85, 0.3, 0.1],
    [1],
  ][instrument]
  const pad = instrument === 3
  const tail = instrument === 4 ? 0.015 : pad ? 0.23 : 0.08
  levels.forEach((a, i) => {
    const osc = ctx.createOscillator(),
      amp = ctx.createGain()
    osc.frequency.value = freq * (i + 1) * (1 + (instrument === 0 ? 0.00016 * i * i : 0))
    const peak = 0.17 * gain * a
    amp.gain.setValueAtTime(0, t)
    amp.gain.linearRampToValueAtTime(peak, t + Math.min(pad ? 0.13 : 0.007, d / 2))
    amp.gain.exponentialRampToValueAtTime(
      peak * (instrument < 2 ? Math.max(0.025, Math.exp(-d * (0.9 + i))) : 0.92),
      t + d,
    )
    amp.gain.exponentialRampToValueAtTime(0.00001, t + d + tail)
    osc.connect(amp).connect(bus)
    osc.start(t)
    osc.stop(t + d + tail + 0.005)
  })
}
export function audition(notes: number[], tone = 0, d = 0.75) {
  try {
    const ac = context()
    notes.forEach((m) => sound(main, m, ac.currentTime, d, tone))
  } catch (e) {
    console.warn(e)
  }
}
export function stop() {
  clearInterval(timer)
  cancelAnimationFrame(frame)
  if (track) {
    track.disconnect()
    track = undefined
  }
}
export function play(
  events: Pick<Event, 'm' | 'at' | 'len' | 'gain'>[],
  start: number,
  end: number,
  bpm: number,
  tone: number,
  loop: boolean,
  click: boolean,
  count: boolean,
  onStep: (v: number) => void,
  done: () => void,
  grid: { division: number; beats: number; durations?: number[] } = { division: 2, beats: 4 },
) {
  stop()
  let ac: AudioContext
  try {
    ac = context()
  } catch (e) {
    alert((e as Error).message)
    done()
    return
  }
  const bus = ac.createGain()
  track = bus
  bus.connect(main)
  const bar = grid.division * grid.beats
  const dt = 30 / bpm,
    // Step zero follows the count-in. The first click must be scheduled in the future.
    base = ac.currentTime + 0.065 + (count ? bar * dt : 0),
    length = end - start
  // Variable-tempo practice is a finite score. Use the same clock for audio and playhead.
  const times = [0]
  if (grid.durations) for (const sec of grid.durations) times.push(times.at(-1)! + sec)
  const time = (i: number) => base + (times[i] ?? i * dt)
  let cursor = 0
  let next = count ? -bar : 0,
    prev = -100
  function schedule() {
    while (time(next) < ac.currentTime + 0.18 && (loop || next < length)) {
      const t = time(next),
        step = start + (next % length)
      if ((click || next < 0) && next % grid.division === 0)
        sound(bus, next % bar ? 81 : 88, t, 0.035, 4, 0.58)
      if (next >= 0)
        for (const e of events)
          if (e.at === step)
            sound(bus, e.m, t, e.len * (grid.durations?.[next] ?? dt) * 0.96, tone, e.gain)
      next++
    }
  }
  function draw() {
    while (grid.durations && cursor < length && time(cursor + 1) <= ac.currentTime) cursor++
    const pos =
      grid.durations && ac.currentTime >= base ? cursor : Math.floor((ac.currentTime - base) / dt)
    if (!loop && pos >= length) {
      stop()
      done()
      return
    }
    if (pos !== prev && pos >= (count ? -bar : 0)) {
      onStep(pos < 0 ? pos : start + (pos % length))
      prev = pos
    }
    frame = requestAnimationFrame(draw)
  }
  schedule()
  timer = window.setInterval(schedule, 30)
  draw()
}
