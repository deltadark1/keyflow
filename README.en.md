# Keylab丨圈 · Piano accompaniment practice

Local v0.3.0 preview. Open `preview/Keyflow.html` to practice on screen or switch to instrument mode. The public links and stable release notes below refer to the earlier Keyflow build.

[Play in the browser](https://deltadark1.github.io/keyflow/) · [中文](README.md) · [Offline build](https://github.com/deltadark1/keyflow/releases/latest)

When the singer changes the key at rehearsal, can you keep the same groove? Keyflow turns a chord chart into a playable left and right hand part. The interface and teaching notes are in Simplified Chinese.

![Chord chart and keyboard in E major](docs/lab.png)

## Try a four-bar loop

Open **实验室** (Lab), enter `1 6m 4 5`, select E major and press **应用** (Apply). Start with **长音柱式** (held chords), then try **分解和弦** (broken chords). Switch to G major and listen for Em in bar two. Each column in the roll lasts half a beat.

- Daily practice covers all twelve keys in three rounds of twelve questions.
- Explore 40 chord qualities, 17 scales, nine patterns and four synthesized sounds.
- Practice with the touch keyboard or optional Web MIDI input. Export the part as a MIDI file.
- Choose band members to try different keyboard arrangements. Audio currently covers the keys part in 4/4, with one chord per bar.

Progress stays in this browser. Back up using **我的 → 导出记录** and restore with **导入记录** on a new device. Import replaces the destination profile. The public app works without a login or a model API key.

## Run locally

Use Node.js 24. Run `npm ci`, `npm test`, `npm run build`, then `npm start`. Open [localhost](http://127.0.0.1:4173/). The build also produces a standalone HTML file and a static site in `dist/`.

To report a music issue, include the key, the chord symbols and which notes you expected to hear. Please keep personal practice exports and API keys out of [issues](https://github.com/deltadark1/keyflow/issues).
