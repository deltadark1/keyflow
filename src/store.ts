import { useSyncExternalStore } from 'react'
import { keys, chord } from './theory'
import { type Attempt, type Seed, topics, scope, chartTopics } from './practice'
import { parseSheet, roots } from './library'
import { families, scales } from './rotation'
import { lessons } from './accompaniment'
export const today = () => new Date().toLocaleDateString('sv-SE')
export type Question = {
  kind: string
  k: string
  d: string
  inv?: number
  scaleId?: number
  cycle?: number
  slot?: number
}
export type Result = Question & { ok: boolean; ms: number; date: string }
export type Song = {
  title: string
  k: string
  bpm: number
  band: string[]
  style: number
  lines: string[]
  level: number
}
export type Log = {
  date: string
  k: string
  pattern: number
  lesson: number
  song: string
  pass: boolean
}
export type Arrangement = {
  picks: Record<number, number>
  open: boolean
  auto: boolean
  mode: number
}
export type Score = {
  title: string
  input: string
  k: string
  star: boolean
  arrangement?: Arrangement
}
type Run = {
  assessment?: boolean
  offset?: number
  deck: Seed[]
  cursor: number
  limit: number
  right: number
  slow: number
}
export type StudioPreset = {
  line: string
  k: string
  id: number
  voice: number
  tone: number
  bpm: number
  custom: Record<number, number>
  colors: Record<number, string>
}
const defaults = {
  studioPresets: [] as StudioPreset[],
  instrument: false,
  quiet: false,
  accompaniment: [] as {
    date: string
    lesson: number
    bpm: number
    pass: boolean
    chart: string
  }[],
  study: {} as Record<string, number>,
  plan: { minutes: 5, goal: 0, focus: -1 },
  scores: [] as Score[],
  recommended: -1,
}
const blank = {
  ...defaults,
  attempts: [] as Attempt[],
  stars: [] as string[],
  run: null as Run | null,
  results: [] as Result[],
  logs: [] as Log[],
  due: {} as Record<string, { q: Question; at: number; n: number }>,
  tasks: {} as Record<string, number[]>,
  minutes: [15, 45, 5],
  seconds: {} as Record<string, number>,
  assessment: -1,
  lesson: 0,
  song: {
    title: '',
    k: 'E',
    bpm: 80,
    band: ['贝斯', '吉他', '鼓', '主唱'],
    style: 0,
    lines: ['', '1 6m 4 5', '1 5 6m 4', '', ''],
    level: 0,
  } as Song,
  chart: '1 6m 4 5',
  key: 'E',
}
export type Data = typeof blank
const id = 'keyflow.preview.2'
export function decode(raw: string): Data {
  const x = { ...defaults, attempts: [], stars: [], run: null, ...JSON.parse(raw) }
  function valid(v: Seed) {
    if (
      ![v.t, v.d, v.i, v.j].every((a) => Number.isSafeInteger(a) && a >= 0) ||
      !topics[v.t]?.[v.d + 2] ||
      !roots.includes(v.k) ||
      v.j > 9999
    )
      return false
    const list = scope(v.t, v.d)
    if (
      (v.typed != null && typeof v.typed !== 'boolean') ||
      (v.limit != null && !Number.isFinite(v.limit))
    )
      return false
    if (list.length && v.i >= list.length) return false
    if (v.line !== undefined) {
      if (
        v.chartMode !== undefined
          ? !Number.isInteger(v.chartMode) || chartTopics[v.chartMode] !== v.t
          : v.t !== 6
      )
        return false
      parseSheet(v.line, v.k)
    }
    return v.chartMode === undefined || !!v.line
  }
  if (
    !Array.isArray(x.studioPresets) ||
    !x.studioPresets.every((p: StudioPreset) => {
      const l = lessons[p.id]
      if (
        !l ||
        !Number.isInteger(p.id) ||
        !roots.includes(p.k) ||
        typeof p.line !== 'string' ||
        ![p.voice, p.tone, p.bpm].every(Number.isInteger) ||
        p.voice < 0 ||
        p.voice > 8 ||
        p.tone < 0 ||
        p.tone > 3 ||
        p.bpm < 40 ||
        p.bpm > 160
      )
        return false
      const cs = parseSheet(p.line, p.k)
      return (
        Object.entries(p.custom).every(
          ([idx, i]) =>
            cs[+idx] &&
            Number.isInteger(i) &&
            lessons[i]?.division === l.division &&
            lessons[i].beats === l.beats,
        ) &&
        Object.entries(p.colors).every(
          ([idx, q]) => cs[+idx] && typeof q === 'string' && families.includes(q),
        )
      )
    }) ||
    !Array.isArray(x.accompaniment) ||
    !x.accompaniment.every(
      (s: Data['accompaniment'][number]) =>
        s &&
        typeof s.date === 'string' &&
        typeof s.chart === 'string' &&
        Number.isInteger(s.lesson) &&
        s.lesson >= 0 &&
        s.lesson < lessons.length &&
        Number.isInteger(s.bpm) &&
        s.bpm >= 40 &&
        s.bpm <= 160 &&
        typeof s.pass === 'boolean',
    ) ||
    !x.study ||
    typeof x.study !== 'object' ||
    Array.isArray(x.study) ||
    !Object.values(x.study).every((n) => Number.isFinite(n) && Number(n) >= 0) ||
    !Array.isArray(x.scores) ||
    !x.scores.every(
      (s: Score) =>
        typeof s.title === 'string' &&
        roots.includes(s.k) &&
        typeof s.star === 'boolean' &&
        typeof s.input === 'string' &&
        parseSheet(s.input, s.k).length &&
        (s.arrangement === undefined ||
          (typeof s.arrangement.auto === 'boolean' &&
            typeof s.arrangement.open === 'boolean' &&
            Number.isInteger(s.arrangement.mode) &&
            s.arrangement.mode >= 1 &&
            s.arrangement.mode <= 6 &&
            !!s.arrangement.picks &&
            typeof s.arrangement.picks === 'object' &&
            Object.values(s.arrangement.picks).every(
              (i) => Number.isInteger(i) && i >= 0 && i <= 6,
            ))),
    ) ||
    !Number.isInteger(x.plan?.goal) ||
    x.plan.goal < 0 ||
    x.plan.goal >= 5 ||
    ![3, 5, 10, 15, 20, 30].includes(x.plan.minutes) ||
    ![x.plan.focus, x.recommended].every(
      (i) => Number.isInteger(i) && i >= -1 && i < topics.length,
    ) ||
    !Array.isArray(x.attempts) ||
    !x.attempts.every(
      (a: Attempt) =>
        valid(a) &&
        (a.assisted == null || typeof a.assisted === 'boolean') &&
        (a.duration == null || Number.isFinite(a.duration)) &&
        typeof a.date === 'string' &&
        typeof a.ok === 'boolean' &&
        typeof a.slow === 'boolean' &&
        [a.ms, a.at, a.stage].every(Number.isFinite),
    ) ||
    !Array.isArray(x.stars) ||
    !x.stars.every((s: unknown) => typeof s === 'string') ||
    (x.run !== null &&
      (!Array.isArray(x.run.deck) ||
        !x.run.deck.every(valid) ||
        !Number.isInteger(x.run.cursor) ||
        !x.run.deck[x.run.cursor] ||
        ![x.run.limit, x.run.right, x.run.slow].every(Number.isFinite)))
  )
    throw Error('无效的专项记录')
  function check(a: any, b: any): boolean {
    if (Array.isArray(b)) return Array.isArray(a) && (!b.length || a.every((v) => check(v, b[0])))
    if (b && typeof b === 'object')
      return !!a && typeof a === 'object' && Object.keys(b).every((k) => check(a[k], b[k]))
    return typeof a === typeof b
  }
  const q = { k: '', kind: '', d: '' }
  if (
    !check(
      { ...x, run: undefined },
      {
        ...blank,
        run: undefined,
        results: [{ ...q, ok: true, ms: 0, date: '' }],
        logs: [{ date: '', k: '', pattern: 0, lesson: 0, song: '', pass: true }],
      },
    ) ||
    !Object.values(x.due).every((v) => check(v, { q, at: 0, n: 0 })) ||
    !Object.values(x.tasks).every((a) => check(a, [1])) ||
    !Object.values(x.seconds).every((n) => typeof n === 'number') ||
    !keys.includes(x.key) ||
    !keys.includes(x.song.k) ||
    x.song.lines.length !== 5 ||
    x.minutes.length !== 3 ||
    ![0, 1, 2].includes(x.song.level) ||
    ![0, 1, 2, 3].includes(x.song.style) ||
    !Number.isInteger(x.lesson) ||
    x.lesson < 0 ||
    x.lesson > 7
  )
    throw Error('无效的备份')
  for (const item of [
    ...(Object.values(x.due) as Data['due'][string][]),
    ...x.results.map((q: Result) => ({ q })),
  ]) {
    if (
      !keys.includes(item.q.k) ||
      !['degree', 'reverse', 'ear', 'read', 'key', 'shape', 'voicing', 'scale'].includes(
        item.q.kind,
      )
    )
      throw Error('无效的复习题')
    const c = chord(item.q.d, item.q.k)
    const { inv, scaleId, kind } = item.q
    const { cycle, slot } = item.q
    if (
      (cycle !== undefined || slot !== undefined) &&
      (!Number.isSafeInteger(cycle) ||
        !Number.isInteger(slot) ||
        cycle! < 0 ||
        slot! < 0 ||
        slot! > 35)
    )
      throw Error('无效的通练记录')
    if (
      (kind === 'voicing') !== (inv !== undefined) ||
      (kind === 'scale') !== (scaleId !== undefined) ||
      (inv !== undefined && (!Number.isInteger(inv) || !c.notes[inv])) ||
      (scaleId !== undefined && (!Number.isInteger(scaleId) || !scales[scaleId]))
    )
      throw Error('无效的专项题')
  }
  if (x.logs.some((l: Log) => !Number.isInteger(l.pattern) || l.pattern < 0 || l.pattern >= 9))
    throw Error('无效的织体')
  return x
}
let data = structuredClone(blank)
try {
  const raw = localStorage.getItem(id)
  if (raw) data = decode(raw)
} catch {
  console.warn('无法读取本地记录')
}
const listeners = new Set<() => void>()
export const get = () => data
export const useData = () =>
  useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  }, get)
let warned = false
export function save(p: Partial<Data>) {
  data = { ...data, ...p }
  try {
    localStorage.setItem(id, JSON.stringify(data))
  } catch {
    if (!warned) alert('无法写入本机，请在离开前导出备份。')
    warned = true
  }
  listeners.forEach((fn) => fn())
}
export function finish(i: number) {
  const d = today()
  if (i >= 0) save({ tasks: { ...data.tasks, [d]: [...new Set([...(data.tasks[d] || []), i])] } })
}
export const accuracy = (a: Result[]) =>
  a.length ? Math.round((a.filter((r) => r.ok).length * 100) / a.length) + '%' : '—'
export const dueNow = () => Object.values(data.due).filter((x) => x.at <= Date.now())
export function roundIndex() {
  const rounds = data.results.filter((x) => x.cycle != null && x.slot === 35 && x.date < today())
  return rounds.length ? rounds.at(-1)!.cycle! + 1 : 0
}
export function record(q: Question, ok: boolean, ms: number) {
  const due = { ...data.due },
    key =
      q.k +
      ':' +
      q.kind +
      ':' +
      q.d +
      (q.inv != null ? ':' + q.inv : q.scaleId != null ? ':' + q.scaleId : ''),
    old = due[key]
  const { cycle, slot, ...retry } = q
  if (!ok) due[key] = { q: retry, n: 0, at: Date.now() }
  else if (old) {
    if (old.n >= 3) delete due[key]
    else due[key] = { q: retry, n: old.n + 1, at: Date.now() + [1, 3, 7][old.n] * 86400000 }
  }
  save({ results: [...data.results, { ...q, ok, ms, date: today() }], due })
}
export function daily() {
  const done = data.tasks[today()] || []
  const day = Object.keys(data.tasks).filter((d) => d < today()).length + 1
  const seq = ['E', 'G', 'D', 'A', 'C', 'F', 'Bb', 'B', 'Eb', 'Ab', 'Db', 'F#']
  const recent = data.results.slice(-24)
  const weak = keys
    .map((k) => ({ k, a: recent.filter((x) => x.k === k) }))
    .filter(({ a }) => a.length >= 3 && a.filter((x) => x.ok).length / a.length < 0.65)
    .sort((a, b) => b.a.length - a.a.length)[0]
  const practice = (day - 1) % 7 < data.minutes[2]
  const k = weak?.k || seq[(day - 1) % 12]
  const ratio = recent.length ? recent.filter((x) => x.ok).length / recent.length : 0
  const last = data.logs.at(-1)
  const pattern =
    last && !last.pass
      ? last.pattern
      : ratio < 0.6
        ? 0
        : [0, 1, 4, 3, 7, 5, 6, 2, 8][(day - 1 + (data.assessment >= 80 ? 1 : 0)) % 9]
  return {
    k,
    day,
    done,
    practice,
    pattern,
    bpm: ratio > 0.85 ? 88 : ratio > 0.6 ? 76 : 60,
    limit: ratio > 0.85 ? 6 : ratio > 0.6 ? 10 : 15,
  }
}
