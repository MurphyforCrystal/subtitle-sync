import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { align } from './align.js'
import { CHUNK, SAMPLE_RATE, SpeechDetector } from './speech.js'
import { readLines, retime } from './subtitles.js'

const weights = readFileSync(new URL('./silero_vad_16k.bin', import.meta.url))

export async function hearSpeech(video, { ffmpeg = 'ffmpeg', onProgress } = {}) {
  const detector = new SpeechDetector(weights.buffer.slice(weights.byteOffset, weights.byteOffset + weights.byteLength))
  const decoder = spawn(ffmpeg, ['-v', 'error', '-i', video, '-map', '0:a:0', '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 'f32le', '-'], { stdio: ['ignore', 'pipe', 'pipe'] })
  let problem = ''
  decoder.stderr.on('data', (data) => { problem += data })
  const closed = new Promise((resolve, reject) => { decoder.on('error', reject); decoder.on('close', resolve) })
  closed.catch(() => {})
  const speech = []
  let rest = Buffer.alloc(0)
  for await (const data of decoder.stdout) {
    const bytes = Buffer.concat([rest, data])
    const size = CHUNK * 4
    let at = 0
    for (; at + size <= bytes.length; at += size) {
      speech.push(detector.probability(new Float32Array(bytes.buffer.slice(bytes.byteOffset + at, bytes.byteOffset + at + size))))
    }
    rest = bytes.subarray(at)
    onProgress?.((speech.length * CHUNK) / SAMPLE_RATE)
  }
  if (await closed) throw new Error(problem.trim() || 'ffmpeg could not read the video')
  return Float64Array.from(speech)
}

export async function syncSubtitles(video, text, options) {
  const lines = readLines(text)
  if (lines.length < 20) throw new Error('Too few subtitle lines to match')
  const fix = align(await hearSpeech(video, options), lines, options)
  return { ...fix, text: retime(text, fix) }
}

export { align, readLines, retime }
