<div align="center">

<img src="public/logo.svg" width="64" alt="Keylab丨圈">

# Keylab丨圈

**Read a chart, hear the harmony and arrange both hands**

[Open Keylab](https://deltadark1.github.io/keyflow/)　·　[Download offline HTML](https://github.com/deltadark1/keyflow/releases/download/v0.3.0/Keyflow.html)　·　[Changelog](CHANGELOG.md)　·　[中文](README.md)

**v0.3.0**　 /　 5 learning paths　 /　 74 drill types　 /　 20 accompaniment patterns

</div>

## Accompaniment studio · One progression, different grooves

![Bossa Nova playback with synchronized piano and two-hand timeline](docs/v030/bossa.png)

Play **Dm7 → G7 → Cmaj7 → C6**. In 伴奏, pick 巴萨诺瓦 Bossa Nova, lock the progression with 固定当前和弦, then switch to 放克 Funk. Listen for the accents that move while the harmony stays put. Explore 20 patterns from sustained chords to gospel and blues.

| Question | Try this |
| --- | --- |
| When does the right hand enter? | Tap a subdivision to isolate new attacks. The upper lane shows the right hand, the lower lane the left. |
| Why is the next chord such a stretch? | Compare root-position voicings with nearest-note movement in 练连接. Keep common tones in place. |
| How can four bars build momentum? | In 设计自己的伴奏, sustain the first two bars, break up the third and syncopate the fourth. Pick patterns with matching meter and subdivision. |
| Can I keep the original? | Compare A 原谱 with B 实验版, save up to 30 recent arrangements or export both hands as MIDI. |

## Chart reader · Why does G/B put B in the bass?

![G/B selected with a color-coded keyboard and inversion comparison](docs/v030/inversions.png)

Open 读谱 and tap bar two of **C → G/B → Am → F**. G is the root, B is the bass. Compare inversions in 转位, then hear the descending **C → B → A** line.

- Transpose to D major to see 5/7 become A/C♯. Enter your own chord symbols or reopen a saved chart.
- Use 色彩 to compare C and Cadd9. Listen for the added D, then explore chord tones, broken patterns and harmonic function.
- Select 用这段和弦练双手伴奏 to arrange the applied chords in the studio.

## Music dictionary · From a term to a sound

<table>
<tr><th width="50%">五度圈 · Keys and relative minors</th><th width="50%">音乐风格 · Bass and chord rhythms</th></tr>
<tr><td><img src="docs/v030/fifths.png" alt="五度圈 · Keys and relative minors"></td><td><img src="docs/v030/style.png" alt="音乐风格 · Bass and chord rhythms"></td></tr>
</table>

Search 字典 for **Dm7** and follow related scales and progressions. Explore key signatures on the circle of fifths. Search for **Bossa Nova**, isolate the bass and chords, then take the four-beat example into the studio. The 14 categories include **66 chord types, 29 scale types and 55 progressions**. Use 反查 for reverse lookup.

## Targeted drills · Isolate the difficult step

<table>
<tr><th width="50%">训练 · 13 modules</th><th width="50%">音程 · Interactive lesson</th></tr>
<tr><td><img src="docs/v030/topics.png" alt="训练 · 13 modules"></td><td><img src="docs/v030/interval.png" alt="音程 · Interactive lesson"></td></tr>
</table>

Slow at transposing? Search 训练 for 快速移调. Start with single chords, then add slash chords. Set the key, question count and slow-answer threshold. Open 核心知识手册 for demonstrations and self-checks.

The 74 drill types cover pitch, intervals, modes, chords, harmony, ear training and rhythm. Retry misses in 错题重练 or rotate keys in 十二调轮练. 能力 distinguishes assisted accuracy from independent performance.

## On mobile · A three-minute session

<table>
<tr><th width="33%">今日 · Daily session</th><th width="33%">训练 · Targeted drills</th><th width="33%">伴奏 · Funk playback</th></tr>
<tr><td><img src="docs/v030/mobile-today.png" alt="今日 · Daily session"></td><td><img src="docs/v030/mobile-train.png" alt="训练 · Targeted drills"></td><td><img src="docs/v030/mobile-studio.png" alt="伴奏 · Funk playback"></td></tr>
</table>

今日 defaults to five questions including up to two due reviews. Try G/B 换调五步, mark rhythm onsets or tap eight beats for tempo feedback. 学习 offers five paths covering keyboard geography, transposition, chord construction, listening and accompaniment. Switch between 无琴 and 有琴 in the header. Defined answers are checked automatically. Rate your own live playing.

<details>
<summary>Offline use, backups and development</summary>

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

</details>

## Classic mode · The original daily checklist

Select 经典版 in the header for the original daily plan, chord lab, band accompaniment and classic MIDI input. Choose 新版 to return.

![Classic dashboard with the keyboard cat and daily checklist](docs/v030/classic.png)
