import { Interval, Note } from 'tonal'
import { chord, keys, mod, pc, scale, type Chord } from './theory'
import { families, scales, familyLabels } from './rotation'
export function familyGroup(q: string) {
  if (['', 'm', 'aug', 'dim', '5'].includes(q)) return '三和弦与五和弦'
  if (q.includes('sus')) return '挂留'
  if (q.includes('add')) return '附加音'
  if (q.includes('no')) return '省略'
  if (q.includes('6')) return '六和弦'
  if (['7', 'm7', 'maj7', 'dim7', 'm7b5', 'mMaj7', 'maj7#5'].includes(q)) return '七和弦'
  if (/[b#]/.test(q)) return '变化和弦'
  return '九、十一、十三'
}
export const chordNames = families.map((_, i) => familyLabels[i].split(' · ')[0])
export const roots = [...keys, 'C#', 'Gb', 'Cb']
export const intervals =
  '1P 2m 2M 2A 3m 3M 4P 4A 5d 5P 5A 6m 6M 7d 7m 7M 8P 9m 9M 9A 10m 10M 11P 11A 12P 13m 13M'.split(
    ' ',
  )
export const intervalNames =
  '纯一 小二 大二 增二 小三 大三 纯四 增四 减五 纯五 增五 小六 大六 减七 小七 大七 纯八 小九 大九 增九 小十 大十 纯十一 增十一 纯十二 小十三 大十三'
    .split(' ')
    .map((x) => x + '度')
export const formula = (s: string) =>
  s
    .split(' ')
    .map((i) => {
      const v = Interval.get(i)
      return (v.alt! < 0 ? '♭' : '♯').repeat(Math.abs(v.alt!)) + v.num
    })
    .join(' · ')
export const tones = (k: string, id: number) =>
  scales[id][1].split(' ').map((i) => Note.transpose(k, i))
export const circle = 'Cb Gb Db Ab Eb Bb F C G D A E B F# C#'.split(' ')
export const signatures = circle.map((_, i) =>
  i === 7 ? '无升降' : Math.abs(i - 7) + (i < 7 ? ' 个降号' : ' 个升号'),
)
export const solfege = 'do re mi fa sol la si'.split(' ')
export function fixed(n: string) {
  return n.slice(1) + solfege['CDEFGAB'.indexOf(n[0])]
}
export function roman(c: Chord) {
  const n = 'I II III IV V VI VII'.split(' ')[+c.base.at(-1)! - 1]
  const minor = c.q.startsWith('m') && !c.q.startsWith('maj')
  const dim = c.q.startsWith('dim') || c.q === 'm7b5'
  return (
    c.base.slice(0, -1) +
    (minor || dim ? n.toLowerCase() : n) +
    (c.q === 'm7b5' ? 'ø7' : dim ? c.q.replace('dim', '°') : minor ? c.q.slice(1) : c.q) +
    (c.slash ? '/' + c.bass : '')
  )
}
export function numberSymbol(c: Chord, nash = false) {
  const q = nash && /^m(?!aj)/.test(c.q) ? c.q.replace('m', '-') : c.q
  return (
    c.base + (/^[0-9]/.test(q) ? '(' + q + ')' : q) + (c.slash ? '/' + c.degree.split('/')[1] : '')
  )
}
export function parseSheet(input: string, k: string) {
  const tokens = input
    .trim()
    .replace(/[，,](?=[#b♯♭])/g, '')
    .split(/[\s,，|、→—–]+/)
    .filter(Boolean)
  if (!tokens.length || tokens.length > 64)
    throw Error('每次输入 1 到 64 个和弦，用空格或竖线分隔。')
  return tokens.map((t, i) => {
    try {
      let tok = t.replaceAll('♭', 'b').replaceAll('♯', '#')
      const r = tok.match(/^([b#]*)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(.*)$/)
      if (r) {
        const j = 'I II III IV V VI VII'.split(' ').indexOf(r[2].toUpperCase()) + 1
        tok = r[1] + j + (/^[iv]/.test(r[2]) && !/^[°ø]/.test(r[3]) ? 'm' : '') + r[3]
      }
      return chord(tok.replace(/^([b#]*[1-7])-/, '$1m'), k)
    } catch {
      throw Error('第 ' + (i + 1) + ' 个「' + t + '」无法识别。请核对符号，用空格分开和弦。')
    }
  })
}
// Each row represents one distinct progression, independent of its key.
const source = `基础|1|主属往返|1 5|听属和弦悬住，回到开头才安定。
基础|1|主下属往返|1 4|共同主音贯穿，适合舒展的主歌。
基础|1|正格收束|4 5 1|四级推到五级，听导音回主。
基础|1|完整终止|1 4 5 1|从稳定到紧张再落地，适合段尾。
基础|1|变格收束|1 5 4 1|末尾四到一，比较柔和的落点。
基础|1|阻碍式|1 4 5 6m|五级转向六级，让下一句继续。
流行|1|抒情循环|1 6m 4 5|大调起步，六级转暗，末尾属和弦接回开头。
流行|1|四和弦循环|1 5 6m 4|第五级后绕向小和弦，适合副歌。
流行|1|六级起句|6m 4 1 5|与 1564 同环，从小和弦切入。
流行|1|四级起句|4 1 5 6m|同一循环换重心，听最后的小和弦。
流行|1|台式抒情|4 5 3m 6m|五级后避开主和弦，三级引向六级。
流行|2|长线回归|4 5 3m 6m 2m 5 1|把 4536 接上二五一，适合副歌收尾。
流行|2|六级回转|1 6m 2m 5|把 1645 的四级换成二级，听连续五度。
流行|2|五度链|3m 6m 2m 5 1|根音依次下五度，听落点。
卡农|2|卡农八格|1 5 6m 3m 4 1 4 5|前四格是两组上行五度关系，后四格走向属。
卡农|2|二级变体|1 5 6m 3m 4 1 2m 5|末尾改用二五，适合循环。
卡农|2|级进低音|1 5/7 6m 3m/5 4 1/3 2m 5|从主音逐级下行到二级。
低音线|1|流行下行|1 5/7 6m 4|保留 1564 的根音，低音走 1、7、6、4。
低音线|2|逐级下行|1 5/7 6m 1/5 4|听低音连续下行，上方和弦保持简洁。
低音线|2|上行推动|1 2m 1/3 4 5|一级第一转位搭桥，低音连续上行。
低音线|3|半音线条|1m 1mMaj7/7 1m7/b7 1m6/6|小三和弦上保持共同音，低音半音下行。
小调|1|小调四和弦|1m b6 b3 b7|同主大调作参照，听降三级带来的明亮感。
小调|2|安达卢西亚|1m b7 b6 5|低音连续下行，大属和弦带回小主和弦。
小调|2|小调终止|1m 4m 57 1m|比较自然小调与大属和弦中的导音。
小调|2|小调五度|1m 4m b7 b3 b6 2m7b5 57 1m|按五度思路记忆，末尾半减接属。
摇滚|1|降七推动|1 b7 4 1|两次四度关系，带混合利底亚色彩。
摇滚|1|三和弦上行|b6 b7 1|借同主小调两级推向大主和弦。
摇滚|2|降三降七|1 b3 b7 4|大小调色彩混合，适合反复 riff。
调式|1|多利亚摆动|1m 4|小主接大四，捕捉自然六级。
调式|1|弗里几亚摩擦|1m b2 1m|降二级紧贴主音，半音回落。
调式|2|利底亚悬浮|1maj7 2/1|主音持续，大二级带来升四音。
爵士|2|大调二五一|2m7 57 1maj7|三七音导向，听四级音下行到三级。
爵士|2|小调二五一|2m7b5 57b9 1m|半减与降九增加解决动力。
爵士|2|标准回转|1maj7 67 2m7 57|六级属七指向二级，适合段尾回头。
爵士|3|连续副属|37 67 27 57 1maj7|连续属七沿五度链解决。
爵士|3|三全音替代|2m7 b27 1maj7|降二属七替代五级，低音半音下行。
爵士|3|后门终止|4m7 b77 1maj7|小四与降七属七柔和回到主和弦。
布鲁斯|2|十二小节|17 17 17 17 47 47 17 17 57 47 17 57|四小节一组，末尾五级准备下一轮。
布鲁斯|2|快速换四|17 47 17 17 47 47 17 17 57 47 17 57|第二小节就到四级，比较标准十二小节。
布鲁斯|3|爵士布鲁斯|17 47 17 17 47 #4dim7 17 67 2m7 57 17 57|升四减七连接，尾段加入二五。
Gospel|3|七三六|7m7b5 37 6m7|短暂落在六级小和弦，听副属导向。
Gospel|3|七三六二五一|7m7b5 37b9 6m7 2m7 57 1maj7|把小调与大调的二五一相接。
Gospel|3|半音上行|1 #1dim7 2m7 #2dim7 1/3|减七作经过，低音连续上行。
R&B|2|大七与小七|4maj7 3m7 2m7 1maj7|七和弦级进下行，留出旋律空间。
R&B|3|九音循环|2m9 59 1maj9 67b9|九音保持空气感，六级属七接回二级。
R&B|3|小调色彩|1m9 4m9 b7(13) b3maj7|小调中走向关系大调，注意延伸音。
借用与离调|2|小下属|1 4 4m 1|六级音降半音，再落向五级。
借用与离调|2|指向四级|1 17 4 4m 1|一级加降七，先指向四级再借小下属。
借用与离调|2|指向六级|1 37 6m 4|三级属七的三音向上解决到六级。
借用与离调|2|重属|1 27 57 1|二级属七指向五级，形成属的属。
借用与离调|3|指向新主音|1 6m 27 57 2m/5 5|末尾试把五级听作新主音，转调还需上下文。
巴萨诺瓦|2|大调色彩练习|2m7 57 1maj7 16|先听二五一，再听主和弦七音移向六音。切分节奏请到音乐风格试听。
巴萨诺瓦|3|小调回转练习|2m7b5 57b9 1m6 67b9|末尾六级属七引向二级，循环聆听。节奏需另行选择。
爵士|2|小七延伸|2m9 513 1maj9|二五一换用九音、十三音，比较与基础七和弦的区别。
调式|2|多利亚延伸|1m7 47|四级属七包含自然六级，回小主时注意主音重心。`
export const progressions = source
  .trim()
  .split('\n')
  .map((row) => {
    const [group, level, title, line, tip] = row.split('|')
    return {
      group,
      level: +level,
      title,
      line,
      tip,
      code: line
        .split(' ')
        .map((t) => t.match(/^[b#]*[1-7]/)![0])
        .join(''),
    }
  })
export function substitutes(c: Chord, k: string) {
  const alternatives: Record<string, string[]> = {
    '': ['add9', 'sus2'],
    m: ['m7', 'madd9'],
    '7': ['9', '7sus4'],
    maj7: ['maj9', '6'],
    m7: ['m9', 'm11'],
  }
  return (alternatives[c.q] || []).map((q) =>
    chord(c.base + q + (c.slash ? '/' + c.degree.split('/')[1] : ''), k),
  )
}
export function matches(cs: Chord[]) {
  const line = cs.map((c) => c.degree).join(' ')
  return progressions.filter((p) =>
    (' ' + line + ' ').includes(' ' + p.line.replace(/[()]/g, '') + ' '),
  )
}
export function readings(c: Chord, next?: Chord) {
  const res: string[] = []
  if (next && c.semis.includes(4) && c.semis.includes(10) && mod(pc(c.root) - pc(next.root)) === 7)
    res.push('属七指向 ' + next.root + '，听三音 ' + c.notes[1] + ' 向目标根音解决')
  if (c.base === '4' && /^m(?!aj)/.test(c.q)) res.push('可能借自同主小调的 iv')
  if (c.base === 'b7') res.push('可考虑混合利底亚或同主小调借用')
  if (c.q === 'dim7' && next && mod(pc(next.root) - pc(c.root)) === 1)
    res.push('可能是通往 ' + next.root + ' 的导音减七')
  if (c.slash)
    res.push(
      c.notes.some((n) => pc(n) === pc(c.bass)) ? '指定和弦内低音 ' + c.bass : '独立低音 ' + c.bass,
    )
  return res.join(' · ')
}
export function candidates(cs: Chord[]) {
  return keys
    .map((k) => {
      const s = scale(k).map(pc)
      return { k, n: cs.flatMap((c) => c.notes).filter((n) => s.includes(pc(n))).length }
    })
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
}
export function lookup(notes: number[]) {
  const pcs = new Set(notes.map(mod))
  return keys
    .flatMap((k) => families.map((q) => chord(k + q, 'C')))
    .filter((c) => c.notes.length === pcs.size && c.notes.every((n) => pcs.has(pc(n))))
}
