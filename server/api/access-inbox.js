import { getFxChatSession, fxChatRedis } from "../../lib/fx-chat.js";

// Private bot-code inbox. Never accept a username from the browser as proof
// of identity: the Telegram-issued FXCHAT one-time link establishes a session.
const NAMESPACE = process.env.CODE_ENGINE_NAMESPACE || "userfx:vault";
const CODE_RE = /^(BSIC|PRX0|VIPX)-[A-HJ-NP-Z2-9]{4}$/;
const PLANS = { BSIC: "basic", PRX0: "pro", VIPX: "vip" };

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
  res.setHeader("Vary", "Cookie");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  try {
    // Validated server-side against an HTTP-only, one-time-linked Telegram cookie.
    const session = await getFxChatSession(req);
    if (!session) return res.status(200).json({ ok: true, linked: false, items: [] });

    const redis = fxChatRedis();
    const userId = String(session.userId);
    // The bot writes this index only after successfully issuing a code.
    const saved = await redis.smembers(`${NAMESPACE}:user:${userId}:codes`);
    const codes = [...new Set(saved)].filter((value) => CODE_RE.test(value));
    if (!codes.length) return res.status(200).json({ ok: true, linked: true, items: [] });

    // Hard cap response and concurrent Redis work. Most users have just 1-3 codes.
    // For exceptionally large histories, the bot index is not ordered; this
    // endpoint reads recent or active records from the scanned set only.
    const MAX_SCAN = 250;
    const selected = codes.length > MAX_SCAN ? codes.slice(-MAX_SCAN) : codes;
    const raw = await redis.mget(selected.map((code) => `${NAMESPACE}:code:${code}`));
    const now = Date.now();
    const items = raw.flatMap((value, i) => {
      if (!value) return [];
      try {
        const record = JSON.parse(value);
        const code = selected[i];
        const prefix = code.slice(0, 4);
        if (record.userId == null || String(record.userId) !== userId ||
            record.code !== code || record.source !== "telegram" ||
            record.status !== "active" || record.planId !== PLANS[prefix] ||
            (record.expiresAt && Date.parse(record.expiresAt) <= now)) return [];
        const createdAt = typeof record.createdAt === "string" ? record.createdAt : "";
        return [{ code, prefix, planId: record.planId, stars: Number(record.stars) || null, createdAt }];
      } catch { return []; }
    }).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 3);

    return res.status(200).json({ ok: true, linked: true, items });
  } catch (error) {
    console.error("[access-inbox]", error?.message || "unavailable");
    return res.status(503).json({ ok: false, error: "notifications_unavailable" });
  }
}
