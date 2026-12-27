<p align="center">
  <img src="docs/assets/qinghuai-night.png" alt="The Sixth Student ID, the red window of Qinghuai Middle School and the entry broadcast at 23:47" width="920">
</p>

<h1 align="center">The Sixth Student ID · 第六张学生证</h1>

<p align="center">
  A rules-horror mystery set at Qinghuai Middle School.<br>
  Five classmates stay after school. Six student IDs turn up. One of them is waiting for a face.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Story-10%20acts-955044?style=flat-square" alt="Ten acts">
  <img src="https://img.shields.io/badge/Node.js-20.19%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 20.19+">
  <img src="https://img.shields.io/badge/Local%20saves-SQLite-168f91?style=flat-square&logo=sqlite&logoColor=white" alt="Local SQLite">
  <img src="https://img.shields.io/badge/Endings-4-65564c?style=flat-square" alt="Four endings">
  <a href="https://github.com/shangjing123/qinghuai-night/actions/workflows/pages.yml"><img src="https://github.com/shangjing123/qinghuai-night/actions/workflows/pages.yml/badge.svg" alt="CI and Pages"></a>
</p>

<p align="center">
  <a href="https://shangjing123.github.io/qinghuai-night/"><strong>Project website</strong></a>
  ·
  <a href="https://shangjing123.github.io/qinghuai-night/play/"><strong>Play online</strong></a>
  ·
  <a href="#five-minute-installation"><strong>Five-minute installation</strong></a>
  ·
  <a href="https://github.com/shangjing123/qinghuai-night/issues"><strong>Report an issue</strong></a>
  ·
  <a href="README.zh-CN.md"><strong>简体中文</strong></a>
</p>

> [!NOTE]
> The web edition includes all ten acts, all four endings, 60 captioned cinematics, and recorded Mandarin dialogue. Open it in a browser to play. The game uses Chinese text and supports silent play. No sign-up or API key is required.

> [!IMPORTANT]
> **Fictional school horror.** Expect sudden scares, unsettling sound, disappearances, and unreliable memories. Turn sound off or reduce motion in the player settings. Keep private credentials in `.env.local`. The public site never asks for them.

## What is The Sixth Student ID?

At 23:47 a radio calls your name. The first rule says you must never answer for yourself. Four friends heard it too. Hours later, one of them finds a recording of the roll call. What do you remember saying?

This is a fixed interactive story. Investigate at your own pace, compare accounts, and make one decision per act. A mistake can leave an ink mark or separate a friend from the group. You still reach the school gate. Who arrives with you changes the last conversation.

## Five components

| Component | Everyday use | Scope |
| --- | --- | ---: |
| [Story and dialogue](src/lib/night-script.ts) | Stage one scene at a time, with a cast that remembers earlier choices. | 10 acts |
| [Investigation](src/components/night-evidence.tsx) | Backlight a seal, compare two voices, or recover an impression on paper. | 6 exhibits |
| [Rule notebook](src/lib/rule-notes.ts) | Mark a rule and compare your reasoning with what happened. | 3 verdicts |
| [Voice and ambience](src/components/ambience.tsx) | Replay spoken lines over a browser-generated soundscape. | 4 classmates |
| [Ending gallery](src/components/night-collection.tsx) | Revisit departures and keep a record of each run. | 4 endings |

The [state machine](src/lib/night.ts) is shared by the local application and the static player. Reading the story source or the [editorial notes](docs/青槐中学-剧本精修与创作参考.md) will reveal solutions.

## Online demo vs. local installation

| Capability | [GitHub Pages](https://shangjing123.github.io/qinghuai-night/play/) | Local installation |
| --- | --- | --- |
| Play, investigate, replay and collect endings | Full game | Full game |
| Resume a run | Browser storage on this site | SQLite session linked by a browser cookie |
| Rule marks and preferences | Browser storage | Browser storage |
| Edit scripts, build assets and run tests | Source links | Available in the checkout |
| Optional production credentials | No key field | Private `.env.local` file |

## Requirements

- A modern browser with JavaScript for the game. The [text edition](https://shangjing123.github.io/qinghuai-night/play/#text) also works with JavaScript disabled.
- For local development, Node.js 20.19 or later and npm. Node.js 24 is used for the Pages build.
- For browser tests, Google Chrome. The package ships with prebuilt narration, so recording tools are optional.

| Component | Project version |
| --- | --- |
| Next.js | 16.5.0 |
| React | 19.3.1 |
| Prisma | 6.19.3 |
| Local storage | SQLite |

## Five-minute installation

```sh
git clone https://github.com/shangjing123/qinghuai-night.git
cd qinghuai-night
npm ci
npm run dev
```

Open [127.0.0.1:3000](http://127.0.0.1:3000/). The launch script prepares a local database before starting Next.js.

### Open the game on macOS

Double-click [开始游戏.command](开始游戏.command) to open the local game at [127.0.0.1:3427](http://127.0.0.1:3427/). To keep a MiniMax key for future CG production, double-click [设置API密钥.command](设置API密钥.command). The dialog masks the key and saves it locally. Cancel or leave the field blank to keep the previous value.

### Use the command line

```sh
npm test
npm run typecheck
npm run test:e2e
npm run pages
node scripts/check-pages.mjs
```

The optional key can also be entered in `.env.local`. Copy [the example](.env.example) if the file does not already exist. Set `MINIMAX_API_KEY` only in that private copy. The field is reserved for production work. Saving a value makes no model request. The current edition uses animated storyboards and bundled audio.

## How to play

### Enter the classroom

Play the 26-second broadcast or enter directly. Use **1**, **2** or **3** to choose. **Space** skips speech or continues after a result. **Esc** closes a panel. There is no decision timer.

### Watch a scene

The game loads one [cinematic](src/lib/night-films.ts) at a time. There are 10 arrivals, 28 choice outcomes, 6 investigations, 2 transitions, 6 conditional scenes and 8 variations across the four endings. A single playthrough reveals only part of the 5 minutes and 20 seconds of footage.

Press Space or Escape to skip. The game remembers watched or skipped clips on this browser. In playback settings, choose unseen clips, all clips or manual playback. Reduced motion disables automatic playback. Rewatching a scene leaves your choices intact.

This edition recuts 30 scenes across all ten acts. It combines existing Flow performances, 20 new Flow stills, animated lighting and glass effects, and new Foley. The game remembers which unchanged clips you have seen, along with your choices and endings. See the [cinematic production guide](docs/cg-flow.md) for the shot list and review process.

### Inspect an exhibit

Look for the investigation button in acts 2, 5, 7, 8, 9 and 10. Evidence is optional. Compare what you hear with what you did earlier. The recorded response is a performed line. The game does not record your microphone.

### Keep a rule notebook

Tap the rule to mark it trustworthy, uncertain or untrustworthy. The book in the header holds past entries. A lucky escape and a correct deduction are tracked separately.

### Return to 23:47

Finish all ten acts, then choose **重返 23:47** to play again. Discovered endings remain in the gallery. Replays can skip the familiar pre-choice readings in the first nine acts. Investigation audio, consequences and the last conversation remain available.

## Local data and outputs

| Data | Default location |
| --- | --- |
| Local sessions | `prisma/dev.db` |
| Browser test sessions | `prisma/e2e.db` |
| Local API configuration | `.env.local` |
| Static publication | `_site/` and `_site/play/` |
| Offline review with spoilers | `output/青槐中学-十幕审稿.html` after running `node --import tsx scripts/night-review.tsx` |

Saves stay with the current browser and site. The original share site, GitHub Pages and local server keep separate progress. See [privacy](PRIVACY.md) and [security](SECURITY.md) before sharing logs or publishing a build.

## License

This repository is public for viewing. No separate reuse license has been specified for the original code, writing, art or recordings. Third-party components retain their own licenses.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Describe the act, device, steps and expected result. Hide solutions and endings behind spoiler warnings.
