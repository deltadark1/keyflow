<div align="center">

<img src="public/logo.svg" width="66" alt="Keylab丨圈"/>

# Keylab丨圈 · 即兴键盘练习室

**拿到一张和弦谱，下一拍，双手往哪儿落？**

Practice piano accompaniment in all 12 keys. Turn one chord chart into twenty playable patterns.

[在线练习](https://deltadark1.github.io/keyflow/) · [English](README.en.md) · [离线版](https://github.com/deltadark1/keyflow/releases/latest) · [训练路线](CURRICULUM.md) · [反馈问题](https://github.com/deltadark1/keyflow/issues)

[![GitHub Pages](https://img.shields.io/badge/Keylab-v0.3.0-ef6744)](https://deltadark1.github.io/keyflow/)
![React](https://img.shields.io/badge/React-19-202124)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)
![Web Audio](https://img.shields.io/badge/Web_Audio-PWA-f06443)

</div>

## 今天有三分钟吗？

| 手边有什么 | 从这里开始 | 怎么看结果 |
| :--- | :--- | :--- |
| 只有手机 | 打开「今日」，先做一轮无琴短练 | 点键题自动判题，错题可在「训练」重练 |
| 一台琴 | 切到「有琴」，在「学习」选一条路线 | 分手听示范，跟弹后自己评估 |
| 一张和弦谱 | 在「伴奏」输入级数，换调再听一遍 | 遮住谱子，回忆下一小节 |

[**阅读练习指南 →**](docs/preview.md)　·　[下载 v0.3.0 单文件](https://github.com/deltadark1/keyflow/releases/download/v0.3.0/Keyflow.html)

原 Keyflow 已更名为 **Keylab丨圈**。旧备份仍能导入，离线文件沿用 `Keyflow.html`。可在[历史标签](https://github.com/deltadark1/keyflow/tree/v0.2.0-preview.5)查看上一个预览版源码。

### 经典版演示

![在 E 大调的同一组和弦上切换七和弦和分解织体，观察双手音符与八分音符节奏](docs/lab.png)

排练刚开始，主唱想从 E 调换到 G 调。你手里只有四个数字，键盘声部留给你自己设计。Keylab丨圈让你在同一段音乐里练三件事，读懂级数、选好位置、跟稳节拍。

## 在经典版用四个和弦试一遍

打开[伴奏实验室](https://deltadark1.github.io/keyflow/)，切到「经典版」，点「实验室」，输入 `1 6m 4 5`，选择 E 大调，点「应用」。先弹每小节的第一拍。

| 小节 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| 级数 | 1 | 6m | 4 | 5 |
| E 大调 | E | C♯m | A | B |
| 移到 G 大调 | G | Em | C | D |
| G 调加七音 | Gmaj7 | Em7 | Cmaj7 | D7 |

1. **听低音。** 选「左手」和「循环」，唱出四个根音，再跟着弹。
2. **试两种右手。** 在长音柱式和分解和弦之间切换。绿色是左手，橙色是右手。每一格占半拍。
3. **换调。** 先隐藏字母，再从 E 切到 G。第二小节的 6m 能不能直接落到琴键上？
4. **留空间。** 打开「乐队编配」，勾选贝斯，比较主歌和副歌。决定哪些小节需要少弹几个音。

## 在路上认键，回到琴前合手

<table>
<tr>
<td width="30%"><img src="docs/scale.png" alt="手机上的五声音阶落键训练"></td>
<td width="40%">

**每天 36 题**<br>
三轮分别练音级定位、级数与字母转换、指定低音的和弦手型。每轮覆盖十二个调或根音，可中途续练。

**40 种和弦性质，17 类音阶**<br>
核对具体八度和音阶顺序。遇到十一、十三和弦，还能比较完整构成与实弹省音。

**一段谱，九种织体**<br>
慢速、预备拍、分手、单小节循环。节奏图、键盘高亮、音频和 MIDI 导出共用同一组音乐事件。

</td>
<td width="30%"><img src="docs/mobile.png" alt="手机上的和弦时间轴与分手示范"></td>
</tr>
</table>

<details>
<summary>展开查看每日练习首页</summary>

![今日主课、训练清单、每周进度与快捷入口](docs/today.png)

</details>

## 手机使用与学习记录

<img src="docs/keyflow-qr.png" width="148" alt="扫描二维码打开 Keylab丨圈 练习室">

- 用手机浏览器打开[练习室](https://deltadark1.github.io/keyflow/)，可从分享或菜单中添加到主屏幕。首次完整加载并缓存后可离线练习。
- 无需注册。成绩、错题和排练草稿保存在当前浏览器。换设备、换网址或清理浏览器数据前，到「我的 → 导出记录」，在目标设备上选择「导入记录」。导入会替换目标档案。
- 公开站点不提供账号同步或在线模型。模型指导仅在自行配置后端后开启。浏览器不支持 MIDI 时可点屏幕琴，实琴跟弹用自评记录。
- 当前伴奏采用 4/4 拍、每小节一个和弦。试听为合成键盘声部。完整乐队混音、实琴音频评分及五线谱仍在规划中。

## 开发与验证

使用 Node.js 24，在项目根目录运行以下命令。

```sh
npm ci
npm test
npm run build
npm start
```

访问 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。构建同时生成可静态部署的 `dist/` 和可双击打开的 `Keyflow.html`。浏览器回归使用 `npm run test:browser`，非 Windows 环境需指定 `CHROME_PATH`。

[使用与自托管](GUIDE.md) · [教学设计](DESIGN.md) · [验收记录](VALIDATION.md) · [参与改进](CONTRIBUTING.md) · [更新日志](CHANGELOG.md)

## 一起改进

遇到一个换不顺的和弦？欢迎在 [Issues](https://github.com/deltadark1/keyflow/issues) 留下调性、几小节原创谱例和卡住的拍点。请勿附上个人备份、密钥或未经授权的歌曲资料。如果它帮你完成了一次排练，欢迎点亮 Star。

第三方依赖的许可见 [licenses.txt](public/licenses.txt)。本仓库目前未为原创代码、插画及教学内容指定再分发许可。
