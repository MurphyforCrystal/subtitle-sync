const CLOCK = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{2,3})/
const RANGE = new RegExp(`(${CLOCK.source})(\\s*-->\\s*)(${CLOCK.source})`, 'g')
const DIALOGUE = /^((?:Dialogue|Comment):[^,]*,)([\d:.]+),([\d:.]+),((?:[^,]*,){6})(.*)$/gm
const NOT_SPEECH = /\[[^\]]*\]|\([^)]*\)|<[^>]*>|\{[^}]*\}|[♪#]/g

const seconds = (text) => {
  const [, h = 0, m, s, fraction] = text.match(CLOCK)
  return Number(h) * 3600 + Number(m) * 60 + Number(s) + Number(`0.${fraction}`)
}

const clock = (value, digits, mark, hourDigits) => {
  const units = 10 ** digits
  const total = Math.max(0, Math.round(value * units))
  const pad = (n, width = 2) => String(Math.floor(n)).padStart(width, '0')
  return `${pad(total / units / 3600, hourDigits)}:${pad((total / units / 60) % 60)}:${pad((total / units) % 60)}${mark}${pad(total % units, digits)}`
}

const spoken = (text) => /[\p{L}\p{N}]/u.test(text.replace(NOT_SPEECH, ''))
const isASS = (text) => /^\[Script Info\]/im.test(text)

export function readLines(text) {
  if (isASS(text)) return [...text.matchAll(DIALOGUE)].filter((m) => m[1].startsWith('Dialogue') && spoken(m[5])).map((m) => ({ start: seconds(m[2]), end: seconds(m[3]) }))
  const ranges = [...text.matchAll(RANGE)]
  return ranges.flatMap((m, i) => {
    const body = text.slice(m.index + m[0].length, ranges[i + 1]?.index).split(/\r?\n\r?\n/)[0]
    return spoken(body) ? [{ start: seconds(m[1]), end: seconds(m[7]) }] : []
  })
}

export function retime(text, { ratio, offset }) {
  const move = (value) => seconds(value) * ratio + offset
  if (isASS(text)) return text.replace(DIALOGUE, (_, lead, start, end, style, body) => `${lead}${clock(move(start), 2, '.', 1)},${clock(move(end), 2, '.', 1)},${style}${body}`)
  const mark = /^\uFEFF?WEBVTT/.test(text) ? '.' : ','
  return text.replace(RANGE, (...m) => `${clock(move(m[1]), 3, mark, 2)}${m[6]}${clock(move(m[7]), 3, mark, 2)}`)
}
