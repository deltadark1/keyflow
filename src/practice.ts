import { Interval, Note } from 'tonal'
import { bassLabels, chord, keys, scale, pc, mod, degrees, qualities } from './theory'
import { families, scales } from './rotation'
import {
  chordNames,
  circle,
  signatures,
  solfege,
  fixed,
  tones,
  formula,
  intervalNames,
  intervals,
  progressions,
  parseSheet,
  numberSymbol,
  roman,
} from './library'
export const topics = [
  [
    '音名与琴键',
    '先用成组的两个黑键找 C，再向右数。黑键有等音名，点键按音高判。',
    '音名点键',
    '看键认音',
    '固定唱名',
    '首调唱名',
  ],
  [
    '音程',
    '先数字母判断几度，再数半音确定性质。C 到 F# 是增四，C 到 Gb 是减五。',
    '向上构造',
    '识别音程',
    '向下构造',
    '半音距离',
    '音程点键',
    '单音程转位',
  ],
  [
    '调性与五度圈',
    '沿五度圈顺时针走一格，增加一个升号或减少一个降号。关系小调主音在大调第六级。',
    '看调找调号',
    '调号找大调',
    '关系小调',
    '找属音',
    '同主音小调',
    '找下属音',
  ],
  [
    '音阶与调式',
    '先固定主音，比较每一级与大调的不同。多利亚与自然小调只差第六级。',
    '找指定音',
    '音列辨调式',
    '按序点键',
    '公式辨调式',
  ],
  [
    '和弦构成',
    '从根音出发读公式。C9 含降七音 Bb，Cadd9 只在大三和弦上加 D。',
    '符号找音',
    '组成认符号',
    '点出全部音',
    '公式认性质',
    '性质找符号',
  ],
  [
    '转位与排列',
    '只看最低音判断转位。C/E 的 E 是三音，是第一转位；C/D 的 D 不在三和弦内。',
    '指定转位找低音',
    '看低音辨转位',
    '找共同音',
    '辨认导向音',
    '看琴键辨转位',
    '最短声部连接',
    '斜杠低音点键',
    '低音是否在和弦内',
  ],
  [
    '级数与和弦',
    '先看调号找根音，再保留性质。D 大调第六级是 B，6m7 就是 Bm7。',
    '级数转字母',
    '字母转级数',
    '找音级',
    '根音点键',
    '顺阶七和弦',
    '自然小调三和弦',
  ],
  [
    '谱面互译',
    '数字是相对大调的根音位置。小写罗马数字指小和弦，斜线后指定低音。',
    '字母转罗马',
    '罗马转字母',
    '数字转字母',
    '字母转数字',
    '纳什维尔转字母',
    '五线谱读和弦',
    '低音谱表认音',
    '旋律简谱点键',
  ],
  [
    '快速移调',
    '移动根音与低音，保留二者的级数和和弦性质。C 调 G/B 到 D 调变 A/C#。',
    '单个和弦',
    '斜杠和弦',
    '整段移调',
  ],
  [
    '和弦套路',
    '先把根音唱成数字，再记性质。循环移位会改变开头，做题从指定第一格开始。',
    '级数转整段',
    '字母转整段',
    '补全指定套路',
    '识别套路',
    '听辨进行',
    '比较相同进行',
  ],
  [
    '功能和声',
    '先找目标。大三和弦加小七，根音在目标上方纯五度，是常见的属七解决。',
    '找目标和弦',
    '构造属七',
    '辨调内外',
    '副属与借用',
    '判断终止式',
    '旋律配和弦',
    '属七导向音解决',
  ],
  [
    '听觉辨认',
    '先听最低音，再听三音与七音。音程题按半音距离判断，建议戴耳机。',
    '和弦听辨',
    '上行音程',
    '音阶听辨',
    '听音点键',
    '听短句点键',
  ],
  [
    '节奏与织体 · 双手伴奏',
    '从低音和柱式开始，分手练习分解、琶音和切分，接着给一段和弦设计不同风格的伴奏。',
    '时值换算',
    '织体识别',
    '听节奏找落点',
    '点格写节奏',
    '拍号与分组',
    '休止与延音',
  ],
]
export const routes = [
  { name: '从零认键', ids: [0, 1, 2, 3, 6, 4, 5, 7, 8, 9, 10, 11, 12] },
  { name: '读谱与换调', ids: [2, 6, 7, 8, 9, 10] },
  { name: '拆解陌生和弦', ids: [1, 4, 5, 11, 10] },
  { name: '听懂和弦套路', ids: [3, 6, 9, 10, 11, 12] },
]
const originalInversions = [
  '',
  'm',
  'aug',
  'dim',
  '7',
  'maj7',
  'm7',
  'm7b5',
  'dim7',
  'mMaj7',
  'maj7#5',
]

export const invFamilies = [
  ...originalInversions,
  ...families.filter((q) => !originalInversions.includes(q)),
]
export const span = (n: number) => Array.from({ length: n }, (_, i) => i)
export function scope(t: number, d: number) {
  if (t === 3 || (t === 11 && d === 2)) return scales.map((s) => s[0] as string)
  if (t === 1 && d === 5) return intervalNames.slice(0, 17)
  if (t === 1 || (t === 11 && d === 1)) return intervalNames
  if (t === 4 || (t === 11 && d === 0)) return chordNames.map((s, i) => s + ' · C' + families[i])
  if (t === 5 && (d < 2 || d === 4)) return invFamilies.map((q) => chordNames[families.indexOf(q)])
  if (t === 9 || (t === 8 && d === 2)) return progressions.map((p) => p.group + ' · ' + p.title)
  return []
}
export type Seed = {
  t: number
  d: number
  k: string
  i: number
  j: number
  chartMode?: number
  line?: string
  typed?: boolean
  limit?: number
}
export type Attempt = Seed & {
  assisted?: boolean
  duration?: number
  ok: boolean
  ms: number
  slow: boolean
  date: string
  at: number
  stage: number
}
export type Card = {
  title: string
  answer: string
  choices: string[]
  why: string
  show?: number[]
  target?: number[]
  order?: boolean
  sound?: number[][]
  staff?: string[]
  lowStaff?: number
  slots?: number[]
  voicing?: number[]
}
export function mix<T>(a: T[]) {
  const b = a.slice()
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
export const chartModes = [
  '组成音',
  '琴键定位',
  '低音与转位',
  '共同音',
  '级数转换',
  '十二调移调',
  '听辨',
  '和弦补全',
]
export const chartTopics = [4, 4, 5, 5, 6, 8, 9, 9]
export const formatSlots = (p: number[]) =>
  p.map((i) => String(1 + Math.floor(i / 2)) + (i % 2 ? '&' : '')).join(' ')
export function question({ t, d, k, i, j, line, chartMode }: Seed): Card {
  const s = scale(k),
    v = j % 7,
    n = s[v],
    other = keys[(pc(k) + 1 + (j % 11)) % 12]
  const ask = (
    title: string,
    answer: string,
    options: string[],
    why: string,
    extra: Partial<Card> = {},
  ): Card => ({
    title,
    answer,
    choices: mix([answer, ...mix([...new Set(options)].filter((a) => a !== answer)).slice(0, 3)]),
    why,
    ...extra,
  })
  const keyQ = (title: string, ns: string[], why: string, order = false) =>
    ask(title, ns.join(' '), [], why, { target: ns.map(pc), order })
  const major = s.join(' · '),
    names = keys.map((_, a) => keys[a])
  if (line && chartMode !== undefined) {
    const cs = parseSheet(line, k),
      pos = j % cs.length,
      c = cs[pos],
      next = cs[(pos + 1) % cs.length]
    const alternatives = [...cs, ...degrees.map((x) => chord(x, k))]
    const why =
      c.name +
      ' = ' +
      c.notes.join(' · ') +
      '，低音 ' +
      c.bass +
      '，' +
      k +
      ' 调记作 ' +
      numberSymbol(c)
    if (chartMode === 0)
      return ask(
        c.name + ' 的和弦组成音（不另加低音）？',
        c.notes.join(' '),
        alternatives.map((x) => x.notes.join(' ')),
        why,
      )
    if (chartMode === 1) return keyQ('点出 ' + c.name + ' 的和弦组成音，不另加低音', c.notes, why)
    if (chartMode === 2) {
      const idx = c.notes.findIndex((n) => pc(n) === pc(c.bass))
      const labels = ['非和弦低音', ...bassLabels(c)]
      return ask(
        c.name + ' 的低音位置？',
        labels[idx + 1],
        labels.slice(0, c.notes.length + 1),
        why + '。按公式顺序对照最低音。',
      )
    }
    if (chartMode === 3) {
      const shared = c.notes.filter((n) => next.notes.some((y) => pc(y) === pc(n)))
      return ask(
        c.name + ' → ' + next.name + ' 共同音（按前者顺序，不含额外低音）？',
        shared.join(' ') || '无',
        ['无', ...c.notes, ...next.notes, c.notes.join(' ')],
        c.notes.join(' ') + ' 对照 ' + next.notes.join(' '),
      )
    }
    if (chartMode === 4)
      return ask(
        k + ' 调 · ' + c.name,
        numberSymbol(c),
        alternatives.map((x) => numberSymbol(x)),
        why,
      )
    if (chartMode === 5) {
      const lines = keys.map((key) => cs.map((x) => chord(x.degree, key).name).join(' '))
      return ask(
        k + ' → ' + keys[j % 12] + ' · ' + cs.map((x) => x.name).join(' '),
        lines[j % 12],
        lines,
        cs.map((x) => numberSymbol(x)).join(' '),
      )
    }
    if (chartMode === 6)
      return ask(
        k + ' 调 · 听整段，第 ' + (pos + 1) + ' 格是什么？',
        c.name,
        alternatives
          .filter(
            (x) =>
              x.name !== c.name &&
              !(
                pc(x.bass) === pc(c.bass) &&
                pc(x.root) === pc(c.root) &&
                x.semis.join() === c.semis.join()
              ),
          )
          .map((x) => x.name),
        why,
        { sound: cs.map((x) => [36 + pc(x.bass), ...x.semis.map((m) => 48 + pc(x.root) + m)]) },
      )
    return ask(
      k + ' 调 · 根据原谱补全 ' + cs.map((x, a) => (a === pos ? '？' : x.name)).join(' '),
      c.name,
      alternatives.map((x) => x.name),
      cs.map((x) => x.name).join(' → ') + '。' + why,
    )
  }
  if (t === 0) {
    if (d === 0) return keyQ('找到 ' + n, [n], major)
    if (d === 1) return ask('亮起的键在 ' + k + ' 大调中叫什么？', n, s, major, { show: [pc(n)] })
    if (d === 2)
      return ask(n + ' 的固定唱名？', fixed(n), s.map(fixed), '固定 do 对应 C，保留升降记号。')
    return ask(k + ' 大调中 ' + n + ' 的首调唱名？', solfege[v], solfege, major)
  }
  if (t === 1 || (t === 11 && d === 1)) {
    const a = intervals[i],
      num = Interval.semitones(a)!,
      up = Note.transpose(k, a),
      why = intervalNames[i] + ' · ' + num + ' 个半音'
    if (t === 11)
      return ask(
        '听两个音，相距多少半音？',
        String(num),
        intervals.map((x) => String(Interval.semitones(x))),
        why,
        { sound: [[48 + pc(k)], [48 + pc(k) + num]] },
      )
    if (d === 5) {
      const inv = Interval.invert(a),
        ans = inv === '4d' ? '减四度' : intervalNames[intervals.indexOf(inv)]
      return ask(
        intervalNames[i] + ' 的转位？',
        ans,
        intervalNames.slice(0, 17),
        '度数之和为九，大小互换，增减互换，纯仍为纯。',
      )
    }
    if (d === 3)
      return ask(intervalNames[i] + ' 有几个半音？', String(num), span(23).map(String), why)
    const sign = d === 2 ? '-' : '',
      steps = intervals.map((x) => Note.transpose(k, sign + x))
    if (d === 1)
      return ask(
        k + ' → ' + up + ' 上行' + (num >= 12 ? '（含一个八度）' : '（不足八度）'),
        intervalNames[i],
        intervalNames,
        why,
      )
    if (d === 4) return keyQ(k + ' 上行' + intervalNames[i] + '，点终点', [up], why)
    return ask(k + (d === 2 ? ' 下行' : ' 上行') + intervalNames[i], steps[i], steps, why)
  }
  if (t === 2) {
    const a = circle.indexOf(k)
    if (!d) return ask(k + ' 大调的调号？', signatures[a], signatures, major)
    if (d === 1) return ask(signatures[a] + ' 的大调？', k, circle, major)
    if (d === 2)
      return ask(
        k + ' 大调的关系小调？',
        s[5] + 'm',
        s.map((x) => x + 'm'),
        '找第六级 · ' + major,
      )
    if (d === 4) {
      const minor = tones(k, 1)
      return ask(
        k + ' 大调改为同主音自然小调，哪三个音降低了半音？（选变化后的音）',
        [minor[2], minor[5], minor[6]].join(' '),
        [
          [2, 5, 6],
          [1, 2, 5],
          [2, 4, 6],
        ].map((ids) => ids.map((i) => s[i]).join(' ')),
        '主音不变，降低第 3、6、7 级。' + major + ' → ' + minor.join(' · '),
      )
    }
    if (d === 5)
      return ask(
        k + ' 大调的下属音？',
        s[3],
        s,
        '下属音在主音上方纯四度，属音在上方纯五度。' + major,
      )
    return ask(k + ' 大调的属音？', s[4], s, '第五级 · ' + major)
  }
  if (t === 3 || (t === 11 && d === 2)) {
    const notes = tones(k, i),
      name = scales[i][0],
      pos = j % notes.length,
      why = formula(scales[i][1]) + ' · ' + scales[i][2]
    if (t === 11)
      return ask(
        '听上行音列，辨认调式',
        name,
        scales.map((x) => x[0]),
        why,
        { sound: scales[i][1].split(' ').map((x) => [48 + pc(k) + Interval.semitones(x)!]) },
      )
    if (!d) return ask(k + ' ' + name + ' 的第 ' + (pos + 1) + ' 个音？', notes[pos], notes, why)
    if (d === 2) return keyQ(k + ' ' + name + ' · 从主音起，不重复八度', notes, why, true)
    return ask(
      d === 1 ? notes.join('  ') : formula(scales[i][1]),
      name,
      scales.map((x) => x[0]),
      why,
    )
  }
  if (t === 4 || (t === 11 && d === 0)) {
    const c = chord(k + families[i], k),
      why = chordNames[i] + ' · ' + formula('1P ' + qualities[c.q]),
      opts = families.map((q) => k + q)
    if (t === 11) {
      const sig = (q: string) => chord(k + q, k).semis.join()
      return ask(
        '根音 ' + k + ' · 听完整叠置',
        c.name,
        opts.filter((_, a) => sig(families[a]) !== c.semis.join()),
        why,
        { sound: [c.semis.map((x) => 48 + pc(k) + x)] },
      )
    }
    if (!d)
      return ask(
        c.name + ' 的理论构成？',
        c.notes.join(' '),
        mix(opts)
          .slice(0, 10)
          .map((x) => chord(x, k).notes.join(' ')),
        why,
      )
    if (d === 2) return keyQ(c.name + ' · 点出全部组成音，不限顺序', c.notes, why)
    if (d === 3)
      return ask(
        formula('1P ' + qualities[c.q]),
        chordNames[i],
        chordNames,
        c.name + ' · ' + c.notes.join(' '),
      )
    return ask(
      d === 1 ? c.notes.join('  ') + ' · 按公式顺序' : k + ' ' + chordNames[i],
      c.name,
      opts,
      why,
    )
  }
  if (t === 5 && d >= 6) {
    const x = chord(['5/7', '1/3', '1/2', '4/5', '6m/1', '57/4', '2m/5'][v], k)
    const why =
      '根音是 ' +
      x.root +
      '，斜线右侧指定最低音 ' +
      x.bass +
      '。对照组成音 ' +
      x.notes.join('、') +
      '。'
    if (d === 6) return keyQ(x.name + ' · 只点最低音，忽略八度', [x.bass], why)
    const labels = ['和弦内低音', '非和弦低音']
    return ask(
      x.name + ' · 低音属于左侧和弦吗？',
      labels[Number(!x.notes.includes(x.bass))],
      labels,
      why,
    )
  }
  if (t === 5) {
    const c = chord(k + (d < 2 || d === 4 ? invFamilies[i] : '7'), k),
      p = j % c.notes.length,
      labels = bassLabels(c)
    if (!d)
      return ask(c.name + ' ' + labels[p] + ' 的最低音？', c.notes[p], c.notes, c.notes.join(' '))
    if (d === 1)
      return ask(c.name + ' 以 ' + c.notes[p] + ' 为低音', labels[p], labels, c.notes.join(' '))
    if (d === 4) {
      const bass = 48 + pc(c.notes[p])
      return ask(
        c.name + ' · 看最低亮键判断位置',
        labels[p],
        labels,
        '最低音 ' + c.notes[p] + ' · ' + c.notes.join(' '),
        { voicing: c.notes.map((n) => bass + mod(pc(n) - bass)) },
      )
    }
    if (d === 5) {
      const prev = chord(k, k).notes
      return ask(
        prev.join(' ') + ' 转 ' + s[5] + 'm，保留两个共同音，哪组顺序只动最高音？',
        [s[0], s[2], s[5]].join(' '),
        [
          [s[5], s[0], s[2]],
          [s[2], s[5], s[0]],
        ].map((x) => x.join(' ')),
        '保留根音和三音，五音上行到六级。',
      )
    }
    if (d === 2)
      return ask(
        k + ' 与 ' + s[5] + 'm 的共同音？',
        k + ' ' + s[2],
        [k + ' ' + s[4], s[2] + ' ' + s[4], s[5] + ' ' + s[2]],
        '大调主和弦与六级小和弦保留根音和三音。',
      )
    return ask(
      c.name + ' 的三、七音（无根音骨架）？',
      c.notes[1] + ' ' + c.notes[3],
      [k + ' ' + c.notes[1], c.notes[1] + ' ' + c.notes[2], k + ' ' + c.notes[3]],
      c.notes.join(' '),
    )
  }
  const seq = line ? parseSheet(line, k) : degrees.map((x) => chord(x, k))
  const c = seq[j % seq.length],
    pool = [...seq, ...degrees.map((x) => chord(x, k))]
  if (t === 6 || t === 7) {
    const why = k + ' 大调参照 · ' + major
    if (t === 6 && d >= 4) {
      const minor = d === 5,
        ns = minor ? tones(k, 1) : s
      const forms = minor
        ? ['m', 'dim', '', 'm', 'm', '', '']
        : ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5']
      const all = ns.map((n, i) => n + forms[i])
      return ask(
        k +
          (minor ? ' 自然小调' : ' 大调') +
          ' · 第 ' +
          (v + 1) +
          ' 级顺阶' +
          (minor ? '三' : '七') +
          '和弦？',
        all[v],
        all,
        '沿 ' +
          ns.join(' ') +
          ' 隔一个取一个，得到 ' +
          chord(all[v], k).notes.join(' ') +
          '。全调依次为 ' +
          all.join(' → '),
      )
    }
    if (t === 7 && d === 6) {
      const ns = 'G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4'.split(' '),
        index = j % ns.length
      return ask(
        '低音谱表 · 读出这个音（含八度）',
        ns[index],
        ns,
        '从下往上，五线是 G2 B2 D3 F3 A3，四间是 A2 C3 E3 G3。上加一线是中央 C4。',
        { lowStaff: index },
      )
    }
    if (t === 7 && d === 7) {
      const ids = [v, (v + 2) % 7, (v + 1) % 7]
      return keyQ(
        '1 = ' + k + ' · 按顺序点出旋律 ' + ids.map((i) => i + 1).join('  ') + '（忽略八度）',
        ids.map((i) => s[i]),
        '每个数字代表单音，先排出 ' + major + '，再按数字找位置。',
        true,
      )
    }
    if (t === 6 && d === 2) return ask(k + ' 大调 · 第 ' + (v + 1) + ' 级根音？', n, s, why)
    if (t === 6 && d === 3) return keyQ(k + ' 大调 · 点出第 ' + (v + 1) + ' 级', [n], why)
    if (t === 7 && d === 5)
      return ask(
        '高音谱表 · 识别和弦',
        c.name,
        pool.map((x) => x.name),
        c.notes.join(' · '),
        { staff: c.notes },
      )
    const fmt = (x: typeof c) => (t === 7 && d < 2 ? roman(x) : numberSymbol(x, t === 7 && d === 4))
    const rev = t === 6 ? d === 1 : d === 0 || d === 3
    return ask(
      k + ' 调 · ' + (rev ? c.name : fmt(c)),
      rev ? fmt(c) : c.name,
      pool.map((x) => (rev ? fmt(x) : x.name)),
      why,
    )
  }
  if (t === 8 && d < 2) {
    const src = d ? chord(c.base + c.q + '/' + chord(c.notes[1], k).base, k) : c
    const result = chord(src.degree, other)
    return ask(
      k + ' 调的 ' + src.name + ' → ' + other + ' 调',
      result.name,
      d
        ? [
            result.root + result.q,
            result.root + '7',
            result.root + result.q + '/' + Note.transpose(result.root, '7m'),
          ]
        : keys.map((x) => chord(src.degree, x).name),
      numberSymbol(src) +
        ' · 保留根音和低音的级数。' +
        src.root +
        ' → ' +
        result.root +
        (d
          ? '，低音 ' +
            src.bass +
            ' → ' +
            result.bass +
            '。斜线后的数字指定低音，括号中的 7 才表示七和弦。'
          : ''),
    )
  }
  if (t === 8 || t === 9) {
    const p = progressions[i],
      cs = parseSheet(p.line, k),
      a = cs.map((x) => x.name),
      b = cs.map((x) => numberSymbol(x)),
      pos = j % a.length
    const lines = keys.map((key) =>
      parseSheet(p.line, key)
        .map((x) => x.name)
        .join('  '),
    )
    if (t === 8)
      return ask(k + ' → ' + other + ' · ' + a.join('  '), lines[pc(other)], lines, b.join('  '))
    if (!d) return ask(k + ' 调 · ' + b.join('  '), a.join('  '), lines, p.title + ' · ' + p.tip)
    if (d === 1)
      return ask(
        k + ' 调 · ' + a.join('  '),
        b.join('  '),
        mix(progressions)
          .slice(0, 9)
          .map((x) =>
            parseSheet(x.line, k)
              .map((y) => numberSymbol(y))
              .join('  '),
          ),
        p.tip,
      )
    if (d === 2)
      return ask(
        k +
          ' 调 · ' +
          p.title +
          ' ' +
          p.code +
          ' · ' +
          a.map((x, l) => (pos === l ? '？' : x)).join('  '),
        a[pos],
        pool.map((x) => x.name),
        b.join('  ') + ' · ' + p.tip,
      )
    if (d === 5)
      return ask(
        k + ' 调的 ' + a.join('  ') + '，哪一组在 ' + other + ' 调保留了同样级数？',
        lines[pc(other)],
        mix(progressions)
          .slice(0, 10)
          .map((x) =>
            parseSheet(x.line, other)
              .map((y) => y.name)
              .join('  '),
          ),
        p.tip,
      )
    if (d === 4)
      return ask(
        k + ' 调 · 听根音与和弦',
        b.join('  '),
        mix(progressions)
          .slice(0, 9)
          .map((x) =>
            parseSheet(x.line, k)
              .map((y) => numberSymbol(y))
              .join('  '),
          ),
        p.tip,
        { sound: cs.map((x) => [36 + pc(x.bass), ...x.semis.map((m) => 48 + pc(x.root) + m)]) },
      )
    return ask(
      k + ' 调 · ' + a.join('  '),
      p.title,
      progressions.map((x) => x.title),
      p.code + ' · ' + p.tip,
    )
  }
  if (t === 10) {
    if (d === 4) {
      const opts = ['正格终止', '变格终止', '阻碍终止', '半终止'],
        idx = j % 4
      const pairs = ['5 1', '4 1', '5 6m', '2m 5']
      return ask(
        k +
          ' 大调 · 乐句停在 ' +
          parseSheet(pairs[idx], k)
            .map((x) => x.name)
            .join(' → ') +
          '，按和声走向分类',
        opts[idx],
        opts,
        '看句尾两步。V → I 正格，IV → I 变格，V → vi 阻碍，落在 V 是半终止。',
      )
    }
    if (d === 5) {
      const anchor = seq[v],
        melody = [anchor.notes[1], anchor.notes[2]]
      return ask(
        k + ' 大调 · 旋律重音 ' + melody.join('、') + ' 都要是和弦音，选哪个顺阶三和弦？',
        anchor.name,
        seq.filter((x) => !melody.every((n) => x.notes.includes(n))).map((x) => x.name),
        anchor.name +
          ' 含 ' +
          anchor.notes.join('、') +
          '。这里限定顺阶三和弦，实际配和声还可用经过音或延伸音。',
      )
    }
    if (d === 6) {
      const from = j % 2 ? 3 : 6,
        to = j % 2 ? 2 : 0
      return keyQ(
        s[4] +
          '7 → ' +
          k +
          ' · ' +
          s[from] +
          ' 按常规' +
          (j % 2 ? '下行' : '上行') +
          '半音解决，点目标键',
        [s[to]],
        '属七的三音 ' + s[6] + ' 上行到主音 ' + k + '，七音 ' + s[3] + ' 下行到 ' + s[2] + '。',
      )
    }
    if (d === 3) {
      const x = ['4m', '37', '27', '17'][j % 4],
        reasons = ['借同主小调', '指向六级', '指向五级', '指向四级']
      return ask(
        k +
          ' 大调 · ' +
          chord(x, k).name +
          ' → ' +
          chord(['1', '6m', '5', '4'][j % 4], k).name +
          ' 最直接的解释？',
        reasons[j % 4],
        reasons,
        numberSymbol(chord(x, k)) + ' · 查看目标根音',
      )
    }
    if (d === 2) {
      const x = chord([...degrees, '4m', 'b7', '37', '27', '17', 'b6'][j % 13], k)
      return ask(
        k + ' 自然大调 · ' + x.name,
        x.notes.every((y) => s.includes(y)) ? '调内' : '含调外音',
        ['调内', '含调外音'],
        x.notes.join(' ') + ' 对照 ' + major,
      )
    }
    if (!d)
      return ask(
        k + '7 按正格解决，目标根音？',
        s[3],
        names,
        `从 ${k} 向右数 5 个半音，不算起点，落在 ${s[3]}。五度圈上相当于逆时针一格。`,
      )
    return ask(
      '解决到 ' + k + ' 大三和弦的 V7？',
      s[4] + '7',
      s.map((x) => x + '7'),
      `“解决到”后面的 ${k} 就是目标。黑白键都算，从 ${k} 往右数 7 个半音，不算起点。\n${[k, ...span(6).map((i) => (k.includes('b') ? keys : 'C C# D D# E F F# G G# A A# B'.split(' '))[mod(pc(k) + i + 1)]), s[4]].join(' → ')}。\n找到 ${s[4]}，加 7 得 ${s[4]}7，组成音是 ${chord(s[4] + '7', k).notes.join('、')}。`,
    )
  }
  if (t === 11 && d === 4) {
    const ns = [k, s[1 + (j % 3)], s[4 + (j % 3)]]
    return ask('首音 ' + k + ' · 按顺序点出三个音', ns.join(' '), [], major, {
      target: ns.map(pc),
      order: true,
      sound: ns.map((x) => [48 + pc(k) + mod(pc(x) - pc(k))]),
    })
  }
  if (t === 11)
    return ask('先听 ' + k + '，再点出第二个音', n, [], major, {
      target: [pc(n)],
      sound: [[48 + pc(k)], [48 + pc(k) + mod(pc(n) - pc(k))]],
    })
  if (d === 3) {
    const prompts = [
      '四个正拍',
      '每拍的后半拍',
      '第 1 拍、第 2 拍后半、第 4 拍',
      '只在第 2 和第 4 拍',
      '第 1 拍与第 3 拍各弹两个八分音符',
      '第 1 拍、第二拍后半、第三拍后半',
    ]
    const patterns = [
      [0, 2, 4, 6],
      [1, 3, 5, 7],
      [0, 3, 6],
      [2, 6],
      [0, 1, 4, 5],
      [0, 3, 5],
    ]
    const ix = j % patterns.length
    return ask(
      '4/4 · 点出所有起音位置。' + prompts[ix],
      formatSlots(patterns[ix]),
      patterns.map(formatSlots),
      '每拍两格，数字是正拍，& 是后半拍。只标新落键，延音处不用再点。',
      { slots: patterns[ix] },
    )
  }
  if (d === 4) {
    const groups = ['2/4', '3/4', '4/4', '6/8'],
      ix = j % 4
    return ask(
      '每小节' +
        [
          '两拍，每拍两个八分音符',
          '三拍，每拍两个八分音符',
          '四拍，每拍两个八分音符',
          '两大拍，每拍三个八分音符',
        ][ix] +
        '，选对应拍号',
      groups[ix],
      groups,
      '3/4 常按 2+2+2 数，6/8 常按 3+3 数。两者都有六个八分音符，重音分组不同。',
    )
  }
  if (d === 5) {
    const ns = ['起音', '延音', '休止'],
      ix = j % 3
    return ask(
      '4/4 · ' +
        ['第二拍换一个新音', '第一拍弹二分音符，持续两拍', '第一拍弹四分音符，接一拍休止'][ix] +
        '。第二拍开始时是什么状态？',
      ns[ix],
      ns,
      '先看有无新落键，再看前音是否还占用这一拍。休止时拍子仍要继续数。',
    )
  }
  if (d === 2) {
    const patterns = ['1 · 2 · 3 · 4', '1 · 3', '2 · 4', '1 · 2 · 4'],
      idx = j % 4
    return ask('四下低音标拍，高音落在哪几拍？', patterns[idx], patterns, '每个低音是一拍。', {
      sound: span(4).map((a) => (patterns[idx].includes(String(a + 1)) ? [43, 76] : [43])),
    })
  }
  if (d === 1) {
    const labels = ['柱式', '分解', '半分解', '持续低音']
    return ask(
      ['各音同时落下', '各音逐一奏出', '单音与双音交替', '和弦改变，低音延续'][j % 4],
      labels[j % 4],
      labels,
      '比较音符起点与低音变化。',
    )
  }
  const counts = [1, 2, 3, 4, 6, 8]
  return ask(
    '四分音符为一拍，' +
      ['八分', '四分', '附点四分', '二分', '附点二分', '全'][j % 6] +
      '音符占几拍？',
    String(counts[j % 6] / 2),
    counts.map((x) => String(x / 2)),
    '两个八分音符等于一拍。',
  )
}
export function sameKeys(a: number[], b: number[], order = false) {
  return (
    a.length === b.length &&
    a.every((x, i) => (order ? x === b[i] : b.includes(x))) &&
    new Set(a).size === a.length
  )
}
export const identity = (q: Seed) =>
  JSON.stringify([q.t, q.d, q.k, q.i, q.j, q.line, q.typed || false, q.chartMode])
export function latest(log: Attempt[]) {
  const m = new Map<string, Attempt>()
  for (const a of log) m.set(identity(a), a)
  return [...m.values()]
}
export function record(
  q: Seed,
  log: Attempt[],
  date: string,
  ms: number,
  ok: boolean,
  slow: boolean,
  now = Date.now(),
  assisted = false,
): Attempt {
  const prev = log
    .slice()
    .reverse()
    .find((x) => identity(x) === identity(q))
  const stage =
    !ok || slow || assisted
      ? 0
      : prev && prev.stage > 0
        ? now >= prev.at && prev.date !== date
          ? Math.min(4, prev.stage + 1)
          : prev.stage
        : 1
  const at =
    prev && stage > 0 && prev.stage === stage && now < prev.at
      ? prev.at
      : now + [0, 1, 3, 7, 21][stage] * 86400000
  return { ...q, ok, ms, slow, date, stage, at, assisted }
}
