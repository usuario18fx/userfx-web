"use client";

export default function FXRoomCall() {
  return (
    <iframe title="FX-ROOMCALL" src="/api/nova-studio" allow="camera; microphone; autoplay; fullscreen; clipboard-write" allowFullScreen referrerPolicy="no-referrer" style={{ position: "fixed", inset: 0, width: "100%", height: "100dvh", border: 0, background: "#050607", zIndex: 2147483000 }} />
  );
}
