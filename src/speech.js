export const SAMPLE_RATE = 16e3;
export const CHUNK = 512;
export const CHUNK_DURATION = CHUNK / SAMPLE_RATE;
const WEIGHTS = 309633;
const sigmoid = (x) => 1 / (1 + Math.exp(-x));
function dot(a, from, b, at, count) {
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
  let i = 0;
  for (; i + 3 < count; i += 4) {
    s0 += a[from + i] * b[at + i];
    s1 += a[from + i + 1] * b[at + i + 1];
    s2 += a[from + i + 2] * b[at + i + 2];
    s3 += a[from + i + 3] * b[at + i + 3];
  }
  for (; i < count; i++) s0 += a[from + i] * b[at + i];
  return s0 + s1 + s2 + s3;
}
class Conv {
  constructor(channels, length, weight, bias, out, stride) {
    this.channels = channels;
    this.length = length;
    this.weight = weight;
    this.bias = bias;
    this.out = out;
    this.stride = stride;
    this.outLength = Math.floor((length + 2 - 3) / stride) + 1;
    this.columns = new Float32Array(channels * 3 * this.outLength);
    this.y = new Float32Array(out * this.outLength);
  }
  outLength;
  columns;
  y;
  run(x) {
    const { channels, length, columns, outLength, stride, out, bias, weight, y } = this;
    const size = channels * 3;
    for (let t = 0; t < outLength; t++) {
      for (let k = 0; k < 3; k++) {
        const source = t * stride + k - 1;
        const inside = source >= 0 && source < length;
        for (let c = 0; c < channels; c++) columns[t * size + c * 3 + k] = inside ? x[c * length + source] : 0;
      }
    }
    for (let o = 0; o < out; o++) for (let t = 0; t < outLength; t++) y[o * outLength + t] = Math.max(0, dot(weight, o * size, columns, t * size, size) + bias[o]);
    return y;
  }
}
export class SpeechDetector {
  hidden = new Float32Array(128);
  cell = new Float32Array(128);
  context = new Float32Array(64);
  stft;
  convs;
  inputGates;
  hiddenGates;
  gateBias = new Float32Array(512);
  final;
  finalBias;
  x = new Float32Array(640);
  magnitude = new Float32Array(129 * 4);
  gates = new Float32Array(512);
  constructor(file) {
    if (file.byteLength !== WEIGHTS * 4) throw new Error("Speech model has the wrong size");
    const all = new Float32Array(file);
    let at = 0;
    const take = (count) => all.subarray(at, at += count);
    this.stft = take(258 * 256);
    const c1 = take(128 * 129 * 3), b1 = take(128), c2 = take(64 * 128 * 3), b2 = take(64);
    const c3 = take(64 * 64 * 3), b3 = take(64), c4 = take(128 * 64 * 3), b4 = take(128);
    this.convs = [new Conv(129, 4, c1, b1, 128, 1), new Conv(128, 4, c2, b2, 64, 2), new Conv(64, 2, c3, b3, 64, 2), new Conv(64, 1, c4, b4, 128, 1)];
    this.inputGates = take(512 * 128);
    this.hiddenGates = take(512 * 128);
    const a = take(512), b = take(512);
    for (let i = 0; i < 512; i++) this.gateBias[i] = a[i] + b[i];
    this.final = take(128);
    this.finalBias = take(1)[0];
  }
  reset() {
    this.hidden.fill(0);
    this.cell.fill(0);
    this.context.fill(0);
  }
  probability(samples) {
    const { x, stft, magnitude, hidden, cell, gates } = this;
    x.set(this.context, 0);
    x.set(samples, 64);
    this.context.set(x.subarray(512, 576));
    for (let i = 1; i <= 64; i++) x[575 + i] = x[575 - i];
    for (let bin = 0; bin < 129; bin++) {
      for (let t = 0; t < 4; t++) {
        const re = dot(stft, bin * 256, x, t * 128, 256), im = dot(stft, (129 + bin) * 256, x, t * 128, 256);
        magnitude[bin * 4 + t] = Math.sqrt(re * re + im * im);
      }
    }
    let y = magnitude;
    for (const c of this.convs) y = c.run(y);
    for (let i = 0; i < 512; i++) gates[i] = this.gateBias[i] + dot(this.inputGates, i * 128, y, 0, 128) + dot(this.hiddenGates, i * 128, hidden, 0, 128);
    let z = this.finalBias;
    for (let i = 0; i < 128; i++) {
      cell[i] = sigmoid(gates[128 + i]) * cell[i] + sigmoid(gates[i]) * Math.tanh(gates[256 + i]);
      hidden[i] = sigmoid(gates[384 + i]) * Math.tanh(cell[i]);
      z += this.final[i] * Math.max(hidden[i], 0);
    }
    return sigmoid(z);
  }
}
