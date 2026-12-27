<p align="center"><a href="https://projectexia.com/?utm_source=github&utm_medium=listing&utm_campaign=home&utm_content=subtitle-sync"><img src="assets/header.png" alt="Subtitle Sync"></a></p>

<p align="center">Automatically sync SRT, WebVTT and ASS subtitles with a video</p>

<p align="center">
  <a href="https://projectexia.com/?utm_source=github&utm_medium=listing&utm_campaign=home&utm_content=subtitle-sync#download"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/get-exia-dark.svg"><img src="assets/get-exia-light.svg" height="56" alt="Get Exia"></picture></a>
  <a href="https://projectexia.com/?utm_source=github&utm_medium=listing&utm_campaign=home&utm_content=subtitle-sync"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/website-dark.svg"><img src="assets/website-light.svg" height="56" alt="Website"></picture></a>
  <a href="https://discord.gg/6d5DN9DvUU"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/discord-dark.svg"><img src="assets/discord-light.svg" height="56" alt="Discord"></picture></a>
</p>

<p align="center"><a href="https://projectexia.com/?utm_source=github&utm_medium=listing&utm_campaign=home&utm_content=subtitle-sync#download"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/in-exia-dark.svg"><img src="assets/in-exia-light.svg" width="846" alt="Get automatic subtitle sync in Exia"></picture></a></p>

<p align="center"><img src="assets/before-after.png" alt="Subtitles before and after, under the sound of the video"></p>

## Usage

```sh
npx github:tronschell/subtitle-sync movie.mkv movie.srt
```

```
+7.39 s · 45% sure
movie.synced.srt
```

Needs [ffmpeg](https://ffmpeg.org/download.html) and [Node.js](https://nodejs.org) 18 or later.

## Features

- Fixes subtitles up to 10 minutes early or late
- Fixes 23.976, 24 and 25 fps mismatches
- Works with SRT, WebVTT and ASS

## Test results

| 8 recordings, 14 to 50 minutes | |
| :-- | :-- |
| Subtitles shifted or stretched | 56 of 56 fixed to within 0.1 s |
| Subtitles from another recording | 56 of 56 refused |

[AMI Meeting Corpus](https://groups.inf.ed.ac.uk/ami/corpus/)

## Use in code

```js
import { readFileSync, writeFileSync } from 'node:fs'
import { syncSubtitles } from 'subtitle-sync'

const subtitles = readFileSync('movie.srt', 'utf8')
const { offset, ratio, confidence, text } = await syncSubtitles('movie.mkv', subtitles)

if (confidence > 0.35) writeFileSync('fixed.srt', text)
```

## Credits

[Silero VAD](https://github.com/snakers4/silero-vad)

## Get Exia

<a href="https://projectexia.com/?utm_source=github&utm_medium=listing&utm_campaign=home&utm_content=subtitle-sync#download"><img src="assets/exia.jpg" alt="Project Exia on a Mac, iPhone, iPad and Apple TV"></a>

<a href="https://projectexia.com/?utm_source=github&utm_medium=listing&utm_campaign=home&utm_content=subtitle-sync#download"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/try-exia-dark.svg"><img src="assets/try-exia-light.svg" width="846" alt="Try Exia free"></picture></a>

## License

[MIT](LICENSE)
