export class FFT {
  constructor(atLeast) {
    const n = (this.size = 2 ** Math.ceil(Math.log2(Math.max(atLeast, 2))))
    this.cos = Float64Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n))
    this.sin = Float64Array.from({ length: n / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / n))
    this.order = new Uint32Array(n)
    for (let i = 1; i < n; i++) this.order[i] = (this.order[i >> 1] >> 1) | (i & 1 ? n >> 1 : 0)
  }

  transform(re, im) {
    const { size: n, cos, sin, order } = this
    for (let i = 0; i < n; i++) {
      const j = order[i]
      if (j > i) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]]
      }
    }
    for (let half = 1; half < n; half *= 2) {
      const stride = n / (2 * half)
      for (let at = 0; at < n; at += 2 * half) {
        for (let k = 0; k < half; k++) {
          const a = at + k
          const b = a + half
          const wr = cos[k * stride]
          const wi = -sin[k * stride]
          const xr = re[b] * wr - im[b] * wi
          const xi = re[b] * wi + im[b] * wr
          re[b] = re[a] - xr
          im[b] = im[a] - xi
          re[a] += xr
          im[a] += xi
        }
      }
    }
  }

  forward(signal) {
    const re = new Float64Array(this.size)
    const im = new Float64Array(this.size)
    re.set(signal)
    this.transform(re, im)
    return { re, im }
  }

  correlate(a, b) {
    const re = new Float64Array(this.size)
    const im = new Float64Array(this.size)
    for (let k = 0; k < this.size; k++) {
      re[k] = a.re[k] * b.re[k] + a.im[k] * b.im[k]
      im[k] = -(a.im[k] * b.re[k] - a.re[k] * b.im[k])
    }
    this.transform(re, im)
    return re
  }
}
