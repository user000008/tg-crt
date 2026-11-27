import { INNER_W, INNER_H, createCanvas } from "./canvas.js";

const STARS = [
  { x: 2, y: 0 },
  { x: 13, y: 0 },
  { x: 7, y: 1 },
  { x: 18, y: 1 },
  { x: 3, y: 2 },
];

function drawSky(canvas, frame) {
  for (let i = 0; i < STARS.length; i++) {
    const s = STARS[i];
    const twinkle = (frame + i * 7) % 24 === 0;
    canvas.put(s.x, s.y, twinkle ? "*" : ".");
  }

  canvas.putStr(24, 0, ".-", true);
  canvas.putStr(23, 1, "(", true);
  canvas.putStr(24, 2, "'-", true);
}

function drawMug(canvas, frame) {
  const steamPhase = Math.floor(frame / 3) % 2;
  if (steamPhase === 0) {
    canvas.put(23, 5, ")");
    canvas.put(22, 6, "(");
  } else {
    canvas.put(22, 5, "(");
    canvas.put(23, 6, ")");
  }

  canvas.putStr(21, 7, "|~~~|)", false);
  canvas.putStr(21, 8, "|___|", false);
}

function drawCuteCat(canvas, frame) {
  canvas.putStr(5, 5, "/\\_/\\", false);
  canvas.putStr(4, 6, "( -.- )", false);
  canvas.putStr(4, 7, "/     \\", false);
  canvas.putStr(4, 8, '(")_(")', false);

  const tail = frame % 4;
  if (tail === 0) {
    canvas.put(13, 6, "(");
    canvas.put(13, 7, ")");
    canvas.putStr(11, 8, "_/", true);
  } else if (tail === 1 || tail === 3) {
    canvas.put(14, 6, ")");
    canvas.put(13, 7, "(");
    canvas.putStr(11, 8, "_/", true);
  } else {
    canvas.put(14, 6, "(");
    canvas.put(14, 7, ")");
    canvas.putStr(11, 8, "__/", true);
  }

  const z = frame % 6;
  if (z === 1) {
    canvas.put(10, 4, "z");
  } else if (z === 2) {
    canvas.putStr(11, 3, "zZ", true);
  } else if (z === 3) {
    canvas.putStr(12, 2, "zZz", true);
  } else if (z === 4) {
    canvas.put(14, 1, "Z");
  }
}

export function renderFrame(frame, now = Date.now()) {
  const canvas = createCanvas();

  canvas.putStr(0, INNER_H - 1, "=".repeat(INNER_W), false);

  drawSky(canvas, frame);
  drawCuteCat(canvas, frame);
  drawMug(canvas, frame);

  return canvas.toString();
}
