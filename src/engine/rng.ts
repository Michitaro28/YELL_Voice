/**
 * キー付き乱数。seed とキー（イベントID・日・用途）から毎回独立に値を導く。
 * 「もしも」再プレイで一つの選択を変えても、無関係な乱数列がずれない（設計書 §17）。
 */

function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703,
    h2 = 3144134277,
    h3 = 1013904242,
    h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

function sfc32(a: number, b: number, c: number, d: number): number {
  // 数回回して初期偏りを除く
  let out = 0;
  for (let i = 0; i < 12; i++) {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    out = t >>> 0;
  }
  return out / 4294967296;
}

/** [0, 1) の決定的な値。 */
export function keyedRandom(seed: string, key: string): number {
  const [a, b, c, d] = cyrb128(`${seed}\u0000${key}`);
  return sfc32(a, b, c, d);
}

export function weightedPick<T>(items: readonly { item: T; weight: number }[], r: number): T {
  const total = items.reduce((s, x) => s + x.weight, 0);
  if (items.length === 0) throw new Error('weightedPick: empty');
  if (total <= 0) return items[0]!.item;
  let acc = 0;
  for (const x of items) {
    acc += x.weight;
    if (r * total < acc) return x.item;
  }
  return items[items.length - 1]!.item;
}

/** 画面で使うランダムシード（ゲーム外の乱数）。 */
export function randomSeed(): string {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('');
}
