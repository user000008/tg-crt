import { renderFrame } from "./src/animation.js";

const speedMs = Math.max(50, Number(process.argv[2]) || 250);
let frame = Math.max(1, Number(process.argv[3]) || 1);

function draw() {
  process.stdout.write("\x1b[H\x1b[2J");
  console.log(`tg-crt | frame ${frame} \vert{}${speedMs}ms (Ctrl+C to exit)\n`);
  console.log(renderFrame(frame, Date.now()));
  frame++;
}

draw();
setInterval(draw, speedMs);
