import type { Event } from './patterns'
const bytes = (n: number, len: number) =>
  Array.from({ length: len }, (_, i) => (n >> ((len - 1 - i) * 8)) & 255)
function vlq(n: number) {
  const a = [n & 127]
  while ((n >>= 7)) a.unshift(128 | (n & 127))
  return a
}
export function midi(events: Event[], bpm: number, tone: number, division = 2, beats = 4) {
  const compound = beats === 2 && division === 3
  const ticks = compound ? 720 : 480
  const track = [
    0,
    255,
    81,
    3,
    ...bytes(Math.round(60000000 / (compound ? bpm * 1.5 : bpm)), 3),
    0,
    255,
    88,
    4,
    compound ? 6 : beats,
    compound ? 3 : 2,
    compound ? 36 : 24,
    8,
    0,
    192,
    [0, 4, 16, 89][tone],
  ]
  const notes = events
    .flatMap((x) => [
      [Math.round((x.at * ticks) / division), 144, x.m, Math.round(85 * x.gain)],
      [Math.round(((x.at + x.len) * ticks) / division), 128, x.m, 0],
    ])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
  let prev = 0
  for (const [t, ...msg] of notes) {
    track.push(...vlq(t - prev), ...msg)
    prev = t
  }
  track.push(0, 255, 47, 0)
  return new Uint8Array([
    77,
    84,
    104,
    100,
    0,
    0,
    0,
    6,
    0,
    0,
    0,
    1,
    1,
    224,
    77,
    84,
    114,
    107,
    ...bytes(track.length, 4),
    ...track,
  ])
}
