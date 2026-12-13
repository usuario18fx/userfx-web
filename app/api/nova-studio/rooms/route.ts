import { NextRequest, NextResponse } from "next/server";
import { randomBytes, randomInt, createHash } from "node:crypto";
import Redis from "ioredis";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { readVaultSession } from "../../../../lib/vault-session.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const prefix =
  (process.env.CODE_ENGINE_NAMESPACE || "userfx:vault") + ":nova:v1:";
const ttl = 86400;
const random = () => randomBytes(20).toString("hex");
const valid = (x: unknown) => typeof x === "string" && /^[a-f0-9]{40}$/.test(x);
const clean = (s: unknown, n: number) =>
  typeof s === "string" ? s.trim().slice(0, n) : "";
let redis: Redis | undefined;
function database() {
  if (!process.env.REDIS_URL) throw Error();
  if (!redis) {
    redis = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 4000,
      commandTimeout: 5000,
    });
    redis.on("error", () => {});
  }
  return redis;
}
type Room = {
  id: string;
  owner: string;
  mode: "live" | "private" | "general";
  capacity: number;
  title: string;
  description: string;
  host: string;
  waiting: boolean;
  chat: boolean;
  meetingId?: string;
  expires: number;
  cover: string;
};
function publicInfo(r: Room) {
  const { id, mode, capacity, host, waiting, chat, expires } = r;
  return {
    id,
    mode,
    capacity,
    waiting,
    chat,
    expires,
    ...(mode === "private"
      ? { title: "Sala privada" }
      : { title: r.title, description: r.description, cover: r.cover, host }),
  };
}
export async function POST(req: NextRequest) {
  const reply = (data: object, status = 200) =>
    NextResponse.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  const fail = (error: string, status = 400) => reply({ error }, status);
  if (
    req.headers.get("origin") !== req.nextUrl.origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("Origen inválido", 403);
  if (Number(req.headers.get("content-length")) > 230000)
    return fail("Portada demasiado grande", 413);
  const b = await req.json().catch(() => null);
  if (!b || typeof b.action !== "string") return fail("Solicitud inválida");
  const { action, id, target } = b;
  const url = process.env.LIVEKIT_URL,
    key = process.env.LIVEKIT_API_KEY,
    secret = process.env.LIVEKIT_API_SECRET;
  const ready = !!(url?.startsWith("wss://") && key && secret);
  try {
    const db = database();
    const session = await readVaultSession({
      headers: { cookie: req.headers.get("cookie") || "" },
    });
    const owner = session?.accountId
      ? createHash("sha256")
          .update("nova:" + session.accountId)
          .digest("hex")
      : null;
    const mine = prefix + "owner:" + owner;
    if (action === "list" || action === "create" || action === "resolve") {
      if (!owner || !session?.features?.oncam)
        return fail("Abre FX-ROOMCALL con una sesión válida.", 401);
      if (action === "resolve") {
        if (typeof b.meetingId !== "string" || !/^[0-9]{11}$/.test(b.meetingId)) return fail("Revisa el ID de reunión.");
        const limit = mine + ":lookup:" + Math.floor(Date.now() / 60000);
        const count = await db.incr(limit);
        if (count === 1) await db.expire(limit, 120);
        if (count > 12) return fail("Espera un minuto antes de volver a intentarlo.", 429);
        const resolved = await db.get(prefix + "number:" + b.meetingId);
        if (!resolved || !(await db.exists(prefix + resolved))) return fail("Esta reunión no existe o ya terminó.", 404);
        return reply({ id: resolved });
      }
      await db.zremrangebyscore(mine, "-inf", Date.now());
      if (action === "list") {
        const ids = await db.zrevrange(mine, 0, 19);
        const rooms = await Promise.all(
          ids.map(async (x) => {
            const raw = await db.get(prefix + x);
            if (!raw) return null;
            const r: Room = JSON.parse(raw);
            return r.owner === owner
              ? { id: x, meetingId: r.meetingId, title: r.title, mode: r.mode, expires: r.expires }
              : null;
          }),
        );
        return reply({ rooms: rooms.filter(Boolean), ready });
      }
      if (!ready) return fail("Falta configurar LiveKit en el servidor.", 503);
      if (!["live", "private", "general"].includes(b.mode))
        return fail("Modo inválido");
      if ((await db.zcard(mine)) >= 20)
        return fail("Cierra una sala anterior.", 429);
      const mode = b.mode;
      const capacity =
        mode === "private"
          ? b.capacity === 5
            ? 5
            : 2
          : mode === "live"
            ? 100
            : [5, 10, 25, 50].includes(b.capacity)
              ? b.capacity
              : 10;
      const cover =
        mode !== "private" &&
        typeof b.cover === "string" &&
        b.cover.length <= 200000 &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.cover)
          ? b.cover
          : "";
      const room: Room = {
        id: random(),
        mode,
        owner,
        capacity,
        cover,
        title:
          clean(b.title, 70) ||
          (
            {
              live: "En vivo",
              general: "Sala general",
              private: "Sala privada",
            } as Record<string, string>
          )[mode],
        description: clean(b.description, 180),
        host: clean(b.name, 32) || "Anfitrión",
        waiting: mode === "private" || b.waiting === true,
        chat: b.chat === true && session.features.chat === true,
        expires: Date.now() + ttl * 1000,
      };
      for (let attempt = 0; attempt < 5; attempt++) {
        const number = String(randomInt(10000000000, 100000000000));
        if (await db.set(prefix + "number:" + number, room.id, "EX", ttl, "NX")) {
          room.meetingId = number;
          break;
        }
      }
      if (!room.meetingId) return fail("No se pudo asignar el ID. Inténtalo de nuevo.", 503);
      await db.set(prefix + room.id, JSON.stringify(room), "EX", ttl);
      await db.zadd(mine, room.expires, room.id);
      await db.expire(mine, ttl + 60);
      return reply({ id: room.id, meetingId: room.meetingId });
    }
    if (!valid(id)) return fail("Enlace inválido");
    const k = prefix + id;
    const raw = await db.get(k);
    if (!raw) return fail("Esta sala ha cerrado o el enlace ha caducado.", 404);
    const r: Room = JSON.parse(raw);
    const host = owner === r.owner;
    const cookie = req.cookies.get("nova_guest")?.value;
    if (action === "preview") {
      const response = reply({ ...publicInfo(r), isHost: host, ready });
      if (!valid(cookie))
        response.cookies.set("nova_guest", random(), {
          httpOnly: true,
          sameSite: "lax",
          secure: req.nextUrl.protocol === "https:",
          path: "/api/nova-studio/rooms",
          maxAge: ttl,
        });
      return response;
    }
    if (!ready || !url || !key || !secret)
      return fail("LiveKit no disponible.", 503);
    const service = new RoomServiceClient(
      url.replace(/^wss:/, "https:"),
      key,
      secret,
    );
    const room = "nova-" + id;
    const state = k + ":requests";
    if (action !== "join") {
      if (!host)
        return fail("Solo el anfitrión puede realizar esta acción.", 403);
      if (action === "close") {
        try {
          await service.deleteRoom(room);
        } catch (e) {
          if ((e as { status?: number }).status !== 404)
            return fail("No se pudo cerrar la sala. Vuelve a intentarlo.", 502);
        }
        await db.del(k, state);
        await db.zrem(mine, id);
        return reply({ closed: true });
      }
      if (action === "queue") {
        const all = await db.hgetall(state);
        return reply({
          requests: Object.entries(all)
            .filter(([, v]) => v.startsWith("wait:"))
            .map(([target, v]) => ({ target, name: v.slice(5) })),
        });
      }
      if (!valid(target)) return fail("Participante inválido");
      if (action === "approve" || action === "deny") {
        const pending = await db.hget(state, target);
        if (!pending?.startsWith("wait:"))
          return fail("Solicitud vencida", 409);
        await db.hset(
          state,
          target,
          action === "approve" ? "ok:" + pending.slice(5) : "blocked",
        );
      } else if (action === "remove") {
        await db.hset(state, target, "blocked");
        await db.expire(state, ttl);
        await service.removeParticipant(room, target);
      } else if (action === "mute") {
        const p = await service.getParticipant(room, target);
        for (const track of p.tracks)
          if (track.type === 0)
            await service.mutePublishedTrack(room, target, track.sid, true);
      } else return fail("Acción inválida");
      return reply({ ok: true });
    }
    if (!host && !valid(cookie))
      return fail("Recarga la portada y permite las cookies.", 401);
    const identity = host
      ? "host"
      : createHash("sha256")
          .update(id + ":" + (owner || cookie))
          .digest("hex")
          .slice(0, 40);
    let name = host ? r.host : clean(b.name, 32) || "Invitado";
    if (!host) {
      const status = await db.hget(state, identity);
      if (status === "blocked") return fail("Acceso denegado.", 403);
      if (r.waiting && !status?.startsWith("ok:")) {
        if (!status) {
          if ((await db.hlen(state)) >= 200)
            return fail("Sala de espera llena.", 429);
          await db.hsetnx(state, identity, "wait:" + name);
          await db.expire(state, ttl);
        }
        return reply({ pending: true });
      }
      if (status?.startsWith("ok:")) name = status.slice(3);
    }
    if (host) {
      await service.createRoom({
        name: room,
        maxParticipants: r.capacity,
        emptyTimeout: 300,
        departureTimeout: 60,
      });
    } else {
      const members = await service.listParticipants(room).catch(() => []);
      if (!members.some((m) => m.identity === "host"))
        return fail("El anfitrión todavía no está conectado.", 409);
      if (
        members.length >= r.capacity &&
        !members.some((m) => m.identity === identity)
      )
        return fail("Sala completa.", 409);
    }
    if (!(await db.exists(k))) return fail("Sala cerrada.", 410);
    const token = new AccessToken(key, secret, { identity, name, ttl: 90 });
    const publish = host || r.mode !== "live";
    const chat = r.chat && (!session || session.features.chat === true);
    token.addGrant({
      room,
      roomJoin: true,
      canPublish: publish,
      canSubscribe: true,
      canPublishData: chat,
    });
    return reply({
      token: await token.toJwt(),
      url,
      publish,
      chat,
      isHost: host,
    });
  } catch {
    return fail(
      "No se pudo conectar al servicio de salas. Inténtalo de nuevo.",
      503,
    );
  }
}
