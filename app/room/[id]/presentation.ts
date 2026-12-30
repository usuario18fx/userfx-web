import { Track, type LocalParticipant } from "livekit-client";

export type Item = { url: string; name: string; kind: "video" | "image"; duration: number };
export const limits = { video: 3, image: 5 };
const maxSeconds = 480;

export async function inspectFile(file: File, kind: Item["kind"]): Promise<Item> {
  if (!file.type.startsWith(kind + "/") || file.type === "image/svg+xml")
    throw Error("Formato no admitido.");
  const url = URL.createObjectURL(file);
  const media = kind === "video" ? document.createElement("video") : new Image();
  let timer: number | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      const fail = () => reject(Error("No se pudo leer el archivo."));
      timer = window.setTimeout(fail, 15000);
      media.onerror = fail;
      if (media instanceof HTMLVideoElement) {
        media.preload = "metadata";
        media.onloadedmetadata = () => resolve();
      } else media.onload = () => resolve();
      media.src = url;
    });
    const duration = media instanceof HTMLVideoElement ? media.duration : 0;
    if (media instanceof HTMLVideoElement) {
      if (!media.videoWidth || !Number.isFinite(duration) || duration <= 0)
        throw Error("No se pudo comprobar el video.");
      if (duration > maxSeconds) throw Error("El video supera los 8 minutos.");
    }
    return { url, kind, duration, name: file.name };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  } finally {
    clearTimeout(timer);
    media.onerror = media.onload = media.onloadedmetadata = null;
    media.removeAttribute("src");
  }
}

// One presentation uses the participant's screen slot. Camera and mic stay independent.
export function present(owner: LocalParticipant, item: Item, end: (message?: string) => void) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx || !canvas.captureStream) throw Error("Este navegador no permite transmitir multimedia.");
  if (owner.getTrackPublication(Track.Source.ScreenShare)) throw Error("Termina de compartir pantalla primero.");
  const video = item.kind === "video" ? document.createElement("video") : null;
  const source = video ?? new Image();
  let audio: AudioContext | undefined;
  let mixer: MediaStreamAudioDestinationNode | undefined;
  let timer: number | undefined;
  let stopped = false;
  const tracks: MediaStreamTrack[] = [];
  const cleanup = (track: MediaStreamTrack) => {
    track.stop();
    void owner.unpublishTrack(track).catch(() => {});
  };
  function stop() {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    source.onerror = source.onload = source.onloadeddata = null;
    if (video) {
      video.onended = video.ondurationchange = null;
      video.pause();
    }
    source.removeAttribute("src");
    video?.load();
    tracks.forEach(cleanup);
    mixer?.stream.getTracks().forEach(t => t.stop());
    void audio?.close().catch(() => {});
  }
  function fail() {
    if (!stopped) end("No se pudo transmitir este archivo. Comprueba el formato y tu conexión.");
  }
  async function publish(track: MediaStreamTrack, type: Track.Source) {
    tracks.push(track);
    await owner.publishTrack(track, {
      source: type, name: "fx-media-" + item.kind, simulcast: false,
      screenShareEncoding: {maxBitrate: 2500000, maxFramerate: 24},
    });
    if (stopped) cleanup(track);
  }
  async function start() {
    if (video) {
      video.playsInline = true;
      video.preload = "auto";
      audio = new AudioContext();
      mixer = audio.createMediaStreamDestination();
      const node = audio.createMediaElementSource(video);
      node.connect(mixer);
      node.connect(audio.destination);
      await audio.resume();
      if (stopped) return;
      video.onended = () => end();
      video.ondurationchange = () => {
        if (video.duration > maxSeconds) fail();
      };
    }
    await new Promise<void>((resolve, reject) => {
      source.onerror = () => reject(Error("decode"));
      if (video) video.onloadeddata = () => resolve();
      else source.onload = () => resolve();
      source.src = item.url;
    });
    if (stopped) return;
    source.onerror = fail;
    const w = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
    const h = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
    const scale = Math.min(1, 1280 / Math.max(w,h));
    canvas.width = Math.max(2, Math.round(w * scale / 2) * 2);
    canvas.height = Math.max(2, Math.round(h * scale / 2) * 2);
    function draw() {
      if (video && video.currentTime >= maxSeconds) return end();
      ctx?.drawImage(source, 0, 0, canvas.width, canvas.height);
    }
    draw();
    const [visual] = canvas.captureStream(video ? 24 : 2).getVideoTracks();
    timer = window.setInterval(draw, video ? 42 : 500);
    await publish(visual, Track.Source.ScreenShare);
    if (!stopped && mixer && video) {
      await publish(mixer.stream.getAudioTracks()[0], Track.Source.ScreenShareAudio);
      if (!stopped) await video.play();
    }
  }
  const ready = start().catch(fail);
  return { stop, ready, video };
}
