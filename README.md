# tg-crt

Stateless live ASCII display engine for Telegram channels on Cloudflare Workers.

Edits a single channel message continuously via `editMessageText` using multi-bot rotation and 7-bit ASCII. No database, no KV, no VPS, no media downloads.

<!-- ![demo](./demo.gif) -->

## Setup

1. Create 1–3 bots via [@BotFather](https://t.me/BotFather), add them as **Admins** to your channel, and enable **Post Messages** + **Edit Messages of Others**.
2. Deploy to Cloudflare Workers:

```bash
git clone [https://github.com/user000008/tg-crt.git](https://github.com/user000008/tg-crt.git)
cd tg-crt
npm install -g wrangler
wrangler login
wrangler deploy
```

*(Or fork this repo and import it via **Cloudflare Dashboard → Workers & Pages → Create → Import a repository**.)*

3. Set secrets (`wrangler secret put <NAME>` or in Worker Settings):

| Variable | Required | Notes |
| :--- | :--- | :--- |
| `BOT_TOKEN` | Yes | Primary bot token |
| `CHANNEL_ID` | Yes | `@channel` or `-100...` |
| `MESSAGE_ID` | Yes* | Obtained from `/init` in step 4 |
| `EXTRA_BOT_TOKENS` | No | Comma-separated extra admin bot tokens (`t2,t3`) |
| `STEP_MS` | No | Manual frame interval in ms (`1000`–`10000`) |
| `TEST_KEY` | No | Optional `?key=...` guard for `/init` and `/live` |

4. Visit `https://<your-worker>.workers.dev/init` once, copy the returned `MESSAGE_ID`, and save it as a secret. The 1-minute Cron Trigger (`* * * * *`) handles the rest.

Default refresh rate scales automatically with bot count: `1 bot = 3200ms`, `2 bots = 1800ms`, `3+ bots = 1500ms`.

## Custom Animations

Edit `src/animation.js` and export `renderFrame(frame, now)`:

```js
import { createCanvas, INNER_W, INNER_H } from "./canvas.js";

export function renderFrame(frame, now = Date.now()) {
  const canvas = createCanvas();
  canvas.put(frame % INNER_W, Math.floor(INNER_H / 2), "@");
  return canvas.toString();
}
```

- **Canvas:** `28x10` inner grid (`0..27`, `0..9` from top-left). `canvas.toString()` automatically adds the `30x12` border so Telegram never trims spaces or wraps lines.
- **Helpers (`src/canvas.js`):** `put(x, y, ch)`, `putStr(x, y, str, transparentSpace)`, `hash1(n)`, `clamp(v, min, max)`.
- **Constraints:** Pure 7-bit ASCII only (no emojis, Braille, or Unicode blocks). Keep it deterministic using `frame`, `now`, and `hash1()` instead of `Math.random()`.

Test locally in your terminal before deploying:

```bash
npm run preview           # fast preview (250ms/frame)
node preview.js 1500      # real Telegram cadence
node preview.js 250 41    # start from frame 41
```

## Endpoints

- `GET /` — current frame (`text/plain`)
- `GET /init` — sends initial message and returns `MESSAGE_ID`
- `GET /live?seconds=25&step=1500` — manual test run with JSON stats

## License

MIT
