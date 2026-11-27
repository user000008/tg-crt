export const INNER_W = 28;
export const INNER_H = 10;

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function hash1(n) {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967295;
}

export function createCanvas() {
  const grid = Array.from({ length: INNER_H }, () =>
    Array(INNER_W).fill(" ")
  );

  function put(x, y, ch) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= INNER_W || iy < 0 || iy >= INNER_H) return;
    grid[iy][ix] = ch;
  }

  function putStr(x, y, str, transparentSpace = true) {
    const iy = Math.round(y);
    if (iy < 0 || iy >= INNER_H) return;
    const startX = Math.round(x);
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (transparentSpace && ch === " ") continue;
      const ix = startX + i;
      if (ix >= 0 && ix < INNER_W) {
        grid[iy][ix] = ch;
      }
    }
  }

  function toString() {
    const topBottom = "+" + "-".repeat(INNER_W) + "+";
    const body = grid.map((row) => "|" + row.join("") + "|");
    return [topBottom, ...body, topBottom].join("\n");
  }

  return { put, putStr, toString };
}
