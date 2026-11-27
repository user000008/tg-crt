import { clamp } from "./canvas.js";
import { renderFrame } from "./animation.js";
import {
  getBotTokens,
  getSafeStepMs,
  getFrameNumber,
  sendInitialMessage,
  runLiveLoop,
} from "./engine.js";

export default {
  async scheduled(controller, env, ctx) {
    const now = Date.now();
    const deadline = Math.max(now + 10000, controller.scheduledTime + 58800);
    await runLiveLoop(env, deadline);
  },

  async fetch(request, env) {
    const url = new URL(request.url);

    const checkAuth = () => {
      if (env.TEST_KEY && url.searchParams.get("key") !== env.TEST_KEY) {
        return new Response("Unauthorized", { status: 401 });
      }
      return null;
    };

    if (url.pathname === "/init") {
      const denied = checkAuth();
      if (denied) return denied;

      const now = Date.now();
      const result = await sendInitialMessage(env, renderFrame(1, now));
      return Response.json({ ok: true, MESSAGE_ID: result.message_id });
    }

    if (url.pathname === "/live") {
      const denied = checkAuth();
      if (denied) return denied;

      const seconds = clamp(Number(url.searchParams.get("seconds")) || 25, 5, 58);
      const customStep = Number(url.searchParams.get("step")) || null;
      const deadline = Date.now() + seconds * 1000;

      try {
        const stats = await runLiveLoop(
          env,
          deadline,
          customStep ? clamp(customStep, 900, 10000) : null
        );
        return Response.json({ ok: true, ...stats });
      } catch (err) {
        return Response.json({ ok: false, error: err.message }, { status: 500 });
      }
    }

    const now = Date.now();
    const tokens = getBotTokens(env);
    const stepMs = getSafeStepMs(tokens.length, env);
    const frame = getFrameNumber(now, stepMs);

    return new Response(renderFrame(frame, now), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  },
};
