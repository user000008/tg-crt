import { renderFrame } from "./animation.js";

const EPOCH_START_MS = Date.parse("2026-11-26T00:00:00Z");
const MAX_REQUESTS = 46;
const FETCH_TIMEOUT_MS = 4000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function getBotTokens(env) {
  const list = [env.BOT_TOKEN];
  if (env.EXTRA_BOT_TOKENS) {
    const extras = env.EXTRA_BOT_TOKENS.split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    list.push(...extras);
  }
  return list;
}

export function getSafeStepMs(botCount, env) {
  const manual = Number(env?.STEP_MS);
  if (Number.isFinite(manual) && manual >= 1000 && manual <= 10000) {
    return Math.round(manual);
  }
  if (botCount <= 1) return 3200;
  if (botCount === 2) return 1800;
  return 1500;
}

export function getFrameNumber(now, stepMs) {
  return Math.max(1, Math.floor((now - EPOCH_START_MS) / stepMs) + 1);
}

export async function sendInitialMessage(env, frameText) {
  const url = `https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    body: JSON.stringify({
      chat_id: env.CHANNEL_ID,
      text: `<code>${escapeHtml(frameText)}</code>`,
      parse_mode: "HTML",
      disable_notification: true,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(`sendMessage failed: ${JSON.stringify(data)}`);
  }
  return data.result;
}

async function editLiveMessage(token, channelId, messageId, frameText) {
  const url = `https://api.telegram.org/bot${token}/editMessageText`;
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      body: JSON.stringify({
        chat_id: channelId,
        message_id: Number(messageId),
        text: `<code>${escapeHtml(frameText)}</code>`,
        parse_mode: "HTML",
      }),
    });
  } catch {
    return { ok: false, retryAfterMs: 1000 };
  }

  const data = await res.json();
  if (res.ok && data.ok) return { ok: true };
  if (data?.description?.includes("message is not modified")) {
    return { ok: true, skipped: true };
  }
  if (res.status === 429 && data?.parameters?.retry_after) {
    return {
      ok: false,
      retryAfterMs: (data.parameters.retry_after + 0.5) * 1000,
    };
  }
  throw new Error(
    `editMessageText failed (${res.status}): ${JSON.stringify(data)}`
  );
}

export async function runLiveLoop(env, deadline, customStepMs = null) {
  if (!env.MESSAGE_ID) {
    throw new Error("MESSAGE_ID env var is missing. Visit /init first.");
  }

  const tokens = getBotTokens(env);
  const stepMs = customStepMs ?? getSafeStepMs(tokens.length, env);
  const minDwellMs = Math.round(stepMs * 0.8);
  const cooldownUntil = new Array(tokens.length).fill(0);
  let botCursor = Math.floor(Date.now() / 60000) % tokens.length;

  let requests = 0;
  let updates = 0;
  let rateLimitedCount = 0;
  let failovers = 0;
  let lastFrame = -1;

  function pickAvailableBot(now) {
    for (let i = 0; i < tokens.length; i++) {
      const idx = (botCursor + i) % tokens.length;
      if (now >= cooldownUntil[idx]) {
        botCursor = (idx + 1) % tokens.length;
        return idx;
      }
    }
    return -1;
  }

  while (Date.now() < deadline && requests < MAX_REQUESTS) {
    const now = Date.now();
    const frame = getFrameNumber(now, stepMs);

    if (frame !== lastFrame) {
      const frameText = renderFrame(frame, now);
      let sent = false;

      while (!sent && requests < MAX_REQUESTS && Date.now() < deadline) {
        const tryNow = Date.now();
        const botIdx = pickAvailableBot(tryNow);

        if (botIdx === -1) {
          const earliestReady = Math.min(...cooldownUntil);
          const waitMs = earliestReady - tryNow;
          if (waitMs > 0) {
            if (tryNow + waitMs >= deadline) {
              return {
                updates,
                requests,
                botsUsed: tokens.length,
                stepMs,
                rateLimitedCount,
                failovers,
                lastFrame,
              };
            }
            await sleep(waitMs);
          }
          continue;
        }

        requests++;
        const result = await editLiveMessage(
          tokens[botIdx],
          env.CHANNEL_ID,
          env.MESSAGE_ID,
          frameText
        );

        if (result.ok) {
          updates++;
          lastFrame = frame;
          sent = true;
        } else if (result.retryAfterMs) {
          rateLimitedCount++;
          cooldownUntil[botIdx] = Date.now() + result.retryAfterMs;
          if (tokens.length > 1) failovers++;
        }
      }
    }

    if (requests >= MAX_REQUESTS) break;

    const afterNow = Date.now();
    const gridNext = EPOCH_START_MS + frame * stepMs;
    const smoothNext = Math.max(afterNow + minDwellMs, gridNext);
    const waitMs = smoothNext - afterNow;

    if (afterNow + waitMs >= deadline) break;
    await sleep(waitMs);
  }

  return {
    updates,
    requests,
    botsUsed: tokens.length,
    stepMs,
    rateLimitedCount,
    failovers,
    lastFrame,
  };
}
