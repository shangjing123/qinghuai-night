<p align="center">
  <img src="docs/assets/qinghuai-night.png" alt="The Sixth Student ID, the red window of Qinghuai Middle School and the entry broadcast at 23:47" width="920">
</p>

<h1 align="center">第六张学生证 · 青槐中学</h1>

<p align="center">
  一场从晚自习延续到天亮的校园规则怪谈。<br>
  五个人，六张学生证。空白的那一张，在等一张脸。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Story-10%20acts-955044?style=flat-square" alt="Ten acts">
  <img src="https://img.shields.io/badge/Node.js-20.19%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 20.19+">
  <img src="https://img.shields.io/badge/Local%20saves-SQLite-168f91?style=flat-square&logo=sqlite&logoColor=white" alt="Local SQLite">
  <img src="https://img.shields.io/badge/Endings-4-65564c?style=flat-square" alt="Four endings">
  <a href="https://github.com/shangjing123/qinghuai-night/actions/workflows/pages.yml"><img src="https://github.com/shangjing123/qinghuai-night/actions/workflows/pages.yml/badge.svg" alt="CI and Pages"></a>
</p>

<p align="center">
  <a href="https://shangjing123.github.io/qinghuai-night/"><strong>项目介绍</strong></a>
  ·
  <a href="https://shangjing123.github.io/qinghuai-night/play/"><strong>在线试玩</strong></a>
  ·
  <a href="#五分钟安装"><strong>五分钟安装</strong></a>
  ·
  <a href="https://github.com/shangjing123/qinghuai-night/issues"><strong>反馈问题</strong></a>
  ·
  <a href="README.md"><strong>English</strong></a>
</p>

> [!NOTE]
> 网页版提供完整的十幕剧情、四个结局、60 段带字幕的剧情动画和中文配音。无需下载、注册或填写 API Key。静音时可以阅读全部对白。

> [!IMPORTANT]
> **本作是虚构的校园恐怖故事。** 游戏包含压抑音效、同伴走散和不可靠的记忆。可在播放设置里关闭声音或减少动效。密钥只保存在本机，公开网页不会向玩家索取密钥。

## 什么是《第六张学生证》？

夜里 23:47，广播点了你的名字。第一条守则写着，被点到的人不得亲自应声。你和四个同学都听见了。几个小时后，周既白拿出一段录音。你还记得当时自己说过什么吗？

游戏采用固定剧本。每幕只有一次行动机会，查验物证和标记守则不限时。判断失误会留下墨痕，有时还会与同伴走散。无论选错几次，你都能走到校门口。那时候，还有谁站在你身边？

## 五个组成部分

| 组成部分 | 游玩方式 | 规模 |
| --- | --- | ---: |
| [剧情和对白](src/lib/night-script.ts) | 听同伴说出各自的观察，留意他们记住的往事。 | 10 幕 |
| [物证查验](src/components/night-evidence.tsx) | 用光照透封条、比对声音、拓印纸背压痕。 | 6 处 |
| [守则笔记](src/lib/rule-notes.ts) | 对比眼前和过去的守则，标记可信程度。 | 3 种标记 |
| [人声与音景](src/components/ambience.tsx) | 听角色配音、重播本段、独立控制环境声和人声。 | 4 位同伴 |
| [结局图鉴](src/components/night-collection.tsx) | 回顾每一周目的旅程，保存离校记录。 | 4 个结局 |

本机版本和网页版使用相同的[故事逻辑](src/lib/night.ts)。[剧本精修与创作参考](docs/青槐中学-剧本精修与创作参考.md)包含剧透。

## 在线体验与本机安装

| 功能 | [GitHub Pages 在线版](https://shangjing123.github.io/qinghuai-night/play/) | 本机安装 |
| --- | --- | --- |
| 选择、调查、重玩和图鉴 | 完整游戏 | 完整游戏 |
| 中断续玩 | 当前网站的浏览器存储 | 浏览器 Cookie 对应的本机 SQLite 存档 |
| 守则笔记与设置 | 当前浏览器 | 当前浏览器 |
| 修改剧本、构建和测试 | 可查看源代码 | 可在项目目录中运行 |
| 可选的制作密钥 | 无输入入口 | 本机私有文件 `.env.local` |

## 运行环境

- 游玩需要支持 JavaScript 的现代浏览器。[十幕纯文字版](https://shangjing123.github.io/qinghuai-night/play/#text)也支持关闭 JavaScript 后阅读。
- 本机开发使用 Node.js 20.19 或更高版本及 npm。Pages 构建使用 Node.js 24。
- 浏览器测试需要 Google Chrome。游戏自带配音，普通游玩无需安装语音工具。

| 组件 | 项目版本 |
| --- | --- |
| Next.js | 16.5.0 |
| React | 19.3.1 |
| Prisma | 6.19.3 |
| 本地数据库 | SQLite |

## 五分钟安装

```sh
git clone https://github.com/shangjing123/qinghuai-night.git
cd qinghuai-night
npm ci
npm run dev
```

启动时会自动准备本机数据库。打开 [127.0.0.1:3000](http://127.0.0.1:3000/) 进入游戏。

### 在 Mac 上打开游戏

双击 [开始游戏.command](开始游戏.command) 可启动 [本机游戏](http://127.0.0.1:3427/)。双击 [设置API密钥.command](设置API密钥.command) 打开隐藏输入框，为将来的 MiniMax CG 制作保存密钥。取消或留空会保留原来的设置。

### 使用命令行

```sh
npm test
npm run typecheck
npm run test:e2e
npm run pages
node scripts/check-pages.mjs
```

需要手动配置时，若项目根目录尚无 `.env.local`，复制一份 [.env.example](.env.example) 并重命名为 `.env.local`。在私有副本中填写 `MINIMAX_API_KEY`，保留英文双引号。保存不会发起模型请求。当前画面采用动态分镜。

## 如何游玩

### 进入教室

先听 26 秒入场广播，或直接进校。按 **1、2、3** 选择，**空格**跳过语音或继续，**Esc** 关闭面板。游戏默认手动推进。

### 观看剧情动画

[动画由剧情触发](src/lib/night-films.ts)，逐段加载。共 10 段入场、28 段选择后果、6 段查验、2 段转场、6 段条件剧情和 8 段结局变体，总时长 5 分 20 秒。一次通关只会看到其中一部分。

部分镜头含突发惊吓。点「跳过」或按空格、Esc 可回到游戏。默认只播放本浏览器未看过的片段，跳过也会记为已看。在「播放设置」可切换为每次播放或关闭。开启「减少动效」会停止自动播放。手动重看不会改写选择。

本版重剪了贯穿十幕的 30 段动画，沿用 Google Flow 人物表演，加入 20 张新原画、玻璃和光影特效及拟音。「仅未看」模式保留未改片段的观看记录，剧情进度和结局照常保留。详见[分镜与制作手册](docs/cg-flow.md)。

### 查验物证

第二、五、七、八、九、十幕都可以查验物证。听见熟悉的声音时，可以翻看当时的记录。录音中的回答采用合成角色声，游戏不会开启麦克风。

### 标记守则

点守则标记可信、存疑或不可信。右上角书本可以翻查记录。通关时，守则辨识和行动结果分别复盘。判断错了，也可能碰巧活下来。

### 重返 23:47

完成十幕后可开启新周目，已解锁的结局会保留。二周目可以跳过前九幕选择前的已读配音，仍能听见取证、行动结果和终章对白。

## 本地数据与输出

| 数据 | 默认位置 |
| --- | --- |
| 本机游戏存档 | `prisma/dev.db` |
| 浏览器测试存档 | `prisma/e2e.db` |
| 制作密钥 | `.env.local` |
| GitHub Pages 静态文件 | `_site/` 和 `_site/play/` |
| 离线逐句听稿，含剧透 | 运行 `node --import tsx scripts/night-review.tsx` 后生成 `output/青槐中学-十幕审稿.html` |

原分享站、GitHub Pages 和本机版本各自保存进度。清除网站数据会影响存档。分享日志前请阅读[隐私说明](PRIVACY.md)和[安全说明](SECURITY.md)。

## 许可

本仓库公开供查看。项目尚未另行指定原创代码、剧本、美术与配音的复用许可。第三方组件沿用各自的许可。

## 参与贡献

请先阅读[贡献指南](CONTRIBUTING.md)与[行为准则](CODE_OF_CONDUCT.md)。反馈时写明幕次、设备、操作和预期结果，并为解法和结局添加剧透提示。
