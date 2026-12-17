<div align="center">

<img src="public/logo.svg" width="64" alt="Keylab丨圈">

# Keylab丨圈

**Piano practice on your phone and at the keyboard**

[Open Keylab](https://deltadark1.github.io/keyflow/)　·　[Download offline HTML](https://github.com/deltadark1/keyflow/releases/download/v0.3.0/Keyflow.html)　·　[Changelog](CHANGELOG.md)　·　[中文](README.md)

**v0.3.0**　 /　 5 learning paths　 /　 74 practice directions　 /　 20 accompaniment patterns

</div>

In **C → G/B → Am → F**, what does the left hand play in bar two? What changes when the singer asks for D major?

Keylab丨圈 (formerly Keyflow) lets you tap the bass note, hear the descending C–B–A line, then try different right-hand rhythms at the piano. The interface and lessons are in Simplified Chinese. The labels below match the app.

## Five questions on your phone

<table>
<tr><th width="33%">今日 · Daily</th><th width="33%">学习 · Lessons</th><th width="33%">训练 · Drills</th></tr>
<tr><td><img src="docs/v030/today.png" alt="今日 · Daily"></td><td><img src="docs/v030/learn.png" alt="学习 · Lessons"></td><td><img src="docs/v030/train.png" alt="训练 · Drills"></td></tr>
</table>

- **First lesson** — Choose 学习 → 从零认键 → 看示范. Find a pair of black keys. The white key immediately to their left is C. Try 随堂练 5 题. Other paths cover transposition, chord construction, progressions by ear and two-hand accompaniment.
- **Quiet commute** — Select 无琴 and the three-minute session in 今日. Mute the keys. Up to two due reviews join the current lesson, with listening exercises kept separate.
- **Recurring mistakes** — Open 训练, search for 低音 (bass) or 终止式 (cadences), retry mistakes with 错题重练 or rotate through keys with 十二调轮练.

## Move a progression to D major

<img align="right" width="190" src="docs/v030/bass.png" alt="Tap the bass note of G/B">

Open 今日 → **G/B 换调五步** and try the first question before reading on.

1. Tap B, the note after the slash.
2. B is the third of G major, so this is first inversion.
3. In C major, the chord root and bass are degrees 5 and 7.
4. In D major, those degrees give A and C♯.
5. Play **D → A/C♯ → Bm → G** and listen for the descending bass.

For rhythm practice, mark note attacks on the half-beat grid in 点格写节奏. Tap along with eight flashes in 练 8 拍 to check tempo and timing variation.

<br clear="all">

## Read a chart before playing it

Open 读谱, select G/B in the default chart and inspect the keyboard. Listen with 试听整段 and transpose with 调性与移调. Enter your own symbols, choose a progression or open a saved chart.

![Chart reader with scale degrees and keyboard](docs/v030/chart.png)

Look up `Dm7`, `Dorian` or `Bossa Nova` in 字典. Explore 66 chord types, 29 scale types and 55 progressions.

## Two ways to practice the same chart

Select 用这段和弦练双手伴奏 to take the applied chart into 伴奏.

### Away from the piano

Play 低音与和弦交替. The upper row shows the right hand and the lower row the left. Tap a subdivision to hear new attacks. Use 遮谱点屏练习 to recall bass notes and right-hand attacks. These instant checks stay separate from drill scores.

![On-screen keyboard and note durations](docs/v030/studio.png)

### At the piano

Switch to 有琴. Play **B → A** under the right-hand demo, then swap parts. Use 练连接 to find common tones between chords. Slow down and loop in 专注练习 before playing hands together.

![Hands-separate and hands-together practice](docs/v030/hands.png)

**Arrange your own version.** Compare broken chords, offbeats and Bossa Nova. Change C to Cadd9 in 伴奏设置 and compare A 原谱 with B 实验版. Save up to 30 recent arrangements or export both hands as MIDI.

## Feedback and progress

- Defined answers such as keyboard notes and rhythm onsets are checked automatically. 能力 includes assisted answers in overall accuracy and reports independent successes separately.
- Pass a lesson with three distinct unassisted correct answers. Check longer-term retention in 能力.
- Tempo estimates depend on device latency. Rate your own piano playing after a play-along. There is no microphone grading. MIDI input remains available in 经典版.

## Offline use and backups

No account is required. Add the site to your home screen after caching or open **Keyflow.html** in Chrome or Edge. The repository and file keep their original names for compatibility.

Progress belongs to the current browser and location. Export via 今日 → 记录与备份 before switching devices, browsers or files. Older backups are supported. Import replaces the destination profile. The public site offers no cloud sync or hosted AI service.

## Local development

Use Node.js 24.

```sh
npm ci
npm test
npm run build
npm start
```

[localhost:4173](http://127.0.0.1:4173/) · `dist/` · `Keyflow.html`

After building, run `npm run test:browser` and `node tests/keylab.mjs`. Set `CHROME_PATH` outside Windows.

[Practice guide](docs/preview.md) · [Self-hosting](GUIDE.md) · [Contributing](CONTRIBUTING.md) · [Previous preview](https://github.com/deltadark1/keyflow/tree/v0.2.0-preview.5) · [Issues](https://github.com/deltadark1/keyflow/issues)

See [third-party licenses](public/licenses.txt). No redistribution license has been specified for original code, illustrations or lessons.
