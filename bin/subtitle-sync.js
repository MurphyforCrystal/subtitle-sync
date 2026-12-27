#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { parseArgs } from 'node:util'
import { syncSubtitles } from '../src/index.js'

const { positionals, values } = parseArgs({ allowPositionals: true, options: { force: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })
const [video, subtitles, output] = positionals

if (!subtitles || values.help) {
  console.log('subtitle-sync <video> <subtitles> [output] [--force]')
  process.exit(values.help ? 0 : 1)
}

try {
  const showing = process.stderr.isTTY
  const onProgress = showing ? (s) => process.stderr.write(`\r${Math.floor(s / 60)} min heard`) : undefined
  const { offset, ratio, confidence, text } = await syncSubtitles(video, readFileSync(subtitles, 'utf8'), { onProgress })
  if (showing) process.stderr.write('\r\x1b[K')
  const speed = Math.abs(ratio - 1) > 1e-6 ? ` · ${ratio.toFixed(4)}×` : ''
  console.log(`${offset < 0 ? '−' : '+'}${Math.abs(offset).toFixed(2)} s${speed} · ${Math.round(confidence * 100)}% sure`)
  if (confidence < 0.35 && !values.force) throw new Error('No clear match, nothing written')
  const target = output ?? subtitles.slice(0, -extname(subtitles).length || undefined) + '.synced' + extname(subtitles)
  writeFileSync(target, text)
  console.log(target)
} catch (error) {
  console.error(error.code === 'ENOENT' && error.syscall?.startsWith('spawn') ? 'Install ffmpeg first' : error.message)
  process.exit(1)
}
