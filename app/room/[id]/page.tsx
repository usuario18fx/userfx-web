"use client";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  Room,
  RoomEvent,
  Participant,
  Track,
  ConnectionState,
} from "livekit-client";
import styles from "./room.module.css";

type Info = {
  title: string;
  description?: string;
  mode: "private" | "general" | "live";
  cover?: string;
  host?: string;
  capacity: number;
  isHost: boolean;
  waiting: boolean;
  expires: number;
};
type RequestRow = { name: string; target: string };
function Media({ track, local }: { track: Track; local: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (local && track.kind === Track.Kind.Audio) return;
    const element = track.attach();
    if (local) element.muted = true;
    ref.current?.append(element);
    return () => {
      track.detach(element);
      element.remove();
    };
  }, [track, local]);
  return <div ref={ref} />;
}
export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const [info, setInfo] = useState<Info>();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [mic, setMic] = useState(false);
  const [cam, setCam] = useState(false);
  useEffect(() => {
    try {
      const key = "fx-join:" + id;
      const raw = sessionStorage.getItem(key);
      if (!raw) return;
      sessionStorage.removeItem(key);
      const prefs = JSON.parse(raw);
      if (!(prefs.expires > Date.now())) return;
      if (typeof prefs.name === "string") setName(prefs.name.slice(0, 32));
      setMic(prefs.mic === true);
      setCam(prefs.cam === true);
    } catch {}
  }, [id]);
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [room, setRoom] = useState<Room>();
  const [people, setPeople] = useState<Participant[]>([]);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const [chat, setChat] = useState(false);
  const [publish, setPublish] = useState(false);
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [lockedAudio, setLockedAudio] = useState(false);
  const [pin, setPin] = useState("");
  const current = useRef<Room | null>(null);
  const generation = useRef(0);
  async function api(action: string, target?: string) {
    const res = await fetch("/api/nova-studio/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, target, name }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json();
    if (!res.ok) throw Error(data.error || "Error de conexión");
    return data;
  }
  function report(e: unknown) {
    setError(
      e instanceof Error ? e.message : "No se pudo completar la acción.",
    );
  }
  function leave() {
    generation.current++;
    const active = current.current;
    current.current = null;
    void active?.disconnect();
    setRoom(undefined);
    setPeople([]);
    setMessages([]);
    setRequests([]);
    setWaiting(false);
    setBusy(false);
    setPin("");
  }
  useEffect(() => {
    let active = true;
    setInfo(undefined);
    api("preview")
      .then((data) => {
        if (active) setInfo(data);
      })
      .catch((e) => {
        if (active) report(e);
      });
    const close = () => leave();
    window.addEventListener("pagehide", close);
    return () => {
      active = false;
      window.removeEventListener("pagehide", close);
      leave();
    };
  }, [id]);
  useEffect(() => {
    if (!room || !info?.isHost || !info.waiting) return;
    let active = true;
    const check = () =>
      api("queue")
        .then((data) => {
          if (active) setRequests(data.requests);
        })
        .catch((e) => {
          if (active) report(e);
        });
    void check();
    const t = setInterval(check, 4500);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [room, info]);
  useEffect(() => {
    if (!waiting || busy) return;
    const t = setTimeout(() => void join(), 4000);
    return () => clearTimeout(t);
  }, [waiting, busy]);
  function message(s: string) {
    setMessages((m) => [...m.slice(-79), s]);
  }
  async function join() {
    if (busy || room) return;
    const g = ++generation.current;
    setBusy(true);
    setError("");
    try {
      const auth = await api("join");
      if (g !== generation.current) return;
      if (auth.pending) {
        setWaiting(true);
        return;
      }
      setWaiting(false);
      const call = new Room({ adaptiveStream: true, dynacast: true });
      current.current = call;
      const refresh = () => {
        if (current.current !== call) return;
        setPeople([
          call.localParticipant,
          ...Array.from(call.remoteParticipants.values()),
        ]);
        setLockedAudio(!call.canPlaybackAudio);
      };
      for (const event of [
        RoomEvent.ParticipantConnected,
        RoomEvent.ParticipantDisconnected,
        RoomEvent.TrackSubscribed,
        RoomEvent.TrackUnsubscribed,
        RoomEvent.LocalTrackPublished,
        RoomEvent.LocalTrackUnpublished,
        RoomEvent.TrackMuted,
        RoomEvent.TrackUnmuted,
        RoomEvent.AudioPlaybackStatusChanged,
      ] as const)
        call.on(event, refresh);
      call.on(RoomEvent.Disconnected, () => {
        if (current.current === call) {
          leave();
          setError("Se cerró la conexión.");
        }
      });
      call.on(RoomEvent.DataReceived, (payload, p, kind, topic) => {
        if (auth.chat && topic === "nova" && p && payload.length <= 1600)
          message(
            (p.identity === "host" ? "★ " : "") +
              p.name +
              " · " +
              new TextDecoder().decode(payload).slice(0, 350),
          );
      });
      await call.connect(auth.url, auth.token);
      if (g !== generation.current) {
        await call.disconnect();
        return;
      }
      setRoom(call);
      setPublish(auth.publish);
      setChat(auth.chat);
      if (auth.publish && mic) void call.localParticipant.setMicrophoneEnabled(true).catch(report);
      if (auth.publish && cam) void call.localParticipant.setCameraEnabled(true).catch(report);
      refresh();
    } catch (e) {
      if (g === generation.current) {
        leave();
        report(e);
      }
    } finally {
      if (g === generation.current) setBusy(false);
    }
  }
  async function control(action: string, target?: string) {
    setError("");
    try {
      if (action === "copy") {
        await navigator.clipboard.writeText(location.origin + "/room/" + id);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
        return;
      }
      if (action === "close" && !confirm("¿Cerrar la sala para todos?")) return;
      await api(action, target);
      if (action === "close") {
        leave();
        location.replace("/");
        return;
      }
      if (target) setRequests((old) => old.filter((r) => r.target !== target));
    } catch (e) {
      report(e);
    }
  }
  const local = room?.localParticipant;
  async function send(value: string, clear = false) {
    if (!value.trim() || !local || room?.state !== ConnectionState.Connected)
      return;
    try {
      await local.publishData(new TextEncoder().encode(value), {
        reliable: true,
        topic: "nova",
      });
      message("Yo · " + value);
      if (clear) setText((old) => (old === value ? "" : old));
    } catch (e) {
      report(e);
    }
  }
  const tiles = people.filter(
    (p) => info?.mode !== "live" || p.identity === "host",
  );
  const pinned = tiles.find((p) => p.identity === pin);
  const mode = info?.mode;
  return (
    <main className={styles.page} data-mode={mode}>
      <header>
        <b>
          NOVA /{" "}
          {mode === "live"
            ? "EN VIVO"
            : mode === "private"
              ? "PRIVADO"
              : "GENERAL"}
        </b>
        {info && (
          <button onClick={() => control("copy")}>
            {copied ? "Copiado" : "Copiar enlace"}
          </button>
        )}
        {info?.isHost && (
          <button onClick={() => control("close")}>Cerrar sala</button>
        )}
      </header>
      {error && <p role="alert">{error}</p>}
      {!info && !error && <p>Abriendo portada…</p>}
      {info && !room && (
        <section className={styles.cover}>
          {info.cover && <img src={info.cover} alt="Portada de la sala" />}
          <small>
            {info.host || "Acceso por invitación"} · {info.capacity} plazas
          </small>
          <h1>{info.title}</h1>
          <p>{info.description}</p>
          <p>
            {mode === "live" && !info.isHost
              ? "Entrarás como espectador."
              : "Micrófono " + (mic ? "encendido" : "apagado") + " · Cámara " + (cam ? "encendida" : "apagada")}
          </p>
          {!info.isHost && (
            <input
              aria-label="Tu nombre"
              placeholder="Tu nombre"
              maxLength={32}
              disabled={waiting || busy}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
          <button
            className={styles.primary}
            disabled={busy || waiting}
            onClick={join}
          >
            {waiting
              ? "Esperando aprobación…"
              : busy
                ? "Conectando…"
                : info.isHost
                  ? "Abrir sala"
                  : info.waiting
                    ? "Solicitar acceso"
                    : mode === "live"
                      ? "Ver directo"
                      : "Unirme"}
          </button>
          {waiting && <button onClick={leave}>Dejar de esperar</button>}
          <small>
            Enlace válido hasta {new Date(info.expires).toLocaleString("es")}
          </small>
        </section>
      )}
      {room && local && (
        <>
          <section className={styles.grid}>
            {(pinned ? [pinned] : tiles).map((p) => {
              const tracks = [...p.trackPublications.values()]
                .map((pub) => pub.track)
                .filter(
                  (t): t is Track =>
                    !!t && t.kind === Track.Kind.Video && !t.isMuted,
                );
              return (
                <article key={p.identity}>
                  {!tracks.length && (
                    <strong>{p.name?.slice(0, 1) || "N"}</strong>
                  )}
                  {tracks.map((t) => (
                    <Media key={t.sid} track={t} local={p === local} />
                  ))}
                  <button
                    onClick={() => setPin(pin === p.identity ? "" : p.identity)}
                  >
                    {p.identity === "host" ? "★ " : ""}
                    {p.name} {p.isMicrophoneEnabled ? "" : " · Silenciado"}
                  </button>
                </article>
              );
            })}
          </section>
          {people.flatMap((p) =>
            p === local
              ? []
              : Array.from(p.audioTrackPublications.values()).map((pub) =>
                  pub.track ? (
                    <Media key={pub.trackSid} track={pub.track} local={false} />
                  ) : null,
                ),
          )}
          <nav>
            {lockedAudio && (
              <button onClick={() => room.startAudio().catch(report)}>
                Escuchar
              </button>
            )}
            {publish && (
              <>
                <button
                  aria-pressed={local.isMicrophoneEnabled}
                  onClick={() =>
                    local
                      .setMicrophoneEnabled(!local.isMicrophoneEnabled)
                      .catch(report)
                  }
                >
                  {local.isMicrophoneEnabled ? "Silenciar" : "Activar micro"}
                </button>
                <button
                  aria-pressed={local.isCameraEnabled}
                  onClick={() =>
                    local.setCameraEnabled(!local.isCameraEnabled).catch(report)
                  }
                >
                  {local.isCameraEnabled ? "Apagar cámara" : "Activar cámara"}
                </button>
                {typeof navigator.mediaDevices?.getDisplayMedia ===
                  "function" && (
                  <button
                    onClick={() =>
                      local
                        .setScreenShareEnabled(!local.isScreenShareEnabled)
                        .catch(report)
                    }
                  >
                    {local.isScreenShareEnabled
                      ? "Dejar de compartir"
                      : "Compartir pantalla"}
                  </button>
                )}
              </>
            )}
            <button onClick={leave}>Salir</button>
          </nav>
          {requests.map((q) => (
            <p key={q.target}>
              {q.name} solicita entrar{" "}
              <button onClick={() => control("approve", q.target)}>
                Aceptar
              </button>{" "}
              <button onClick={() => control("deny", q.target)}>
                Rechazar
              </button>
            </p>
          ))}
          <details>
            <summary>Participantes · {people.length}</summary>
            {people.map((p) => (
              <p key={p.identity}>
                {p.identity === "host" ? "★ " : ""}
                {p.name}{" "}
                {info?.isHost && p !== local && (
                  <>
                    {p.isMicrophoneEnabled && (
                      <button onClick={() => control("mute", p.identity)}>
                        Silenciar
                      </button>
                    )}
                    <button onClick={() => control("remove", p.identity)}>
                      Expulsar
                    </button>
                  </>
                )}
              </p>
            ))}
          </details>
          {chat && (
            <details open>
              <summary>Chat</summary>
              <div aria-live="polite">
                {messages.map((s, i) => (
                  <p key={i}>{s}</p>
                ))}
              </div>
              {["👏", "❤️", "🔥"].map((icon) => (
                <button key={icon} onClick={() => send(icon)}>
                  {icon}
                </button>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(text, true);
                }}
              >
                <input
                  aria-label="Mensaje"
                  placeholder="Mensaje"
                  maxLength={350}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <button>Enviar</button>
              </form>
            </details>
          )}
        </>
      )}
    </main>
  );
}
