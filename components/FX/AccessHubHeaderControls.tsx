"use client";
import dynamic from "next/dynamic";
import { MenuButton, MenuOverlay, useMenu } from "./Chrome";
import FxChat from "./FxChat";

const MenuGate = dynamic(() => import("../PrivateRoom/PR-DirectGate"), {
  ssr: false,
  loading: () => <div role="status" className="fx-menu-access-loading">PRIVATE ACCESS...</div>,
});
export function focusAccessIdentity() {
  const field = document.getElementById("fx-ah-username");
  field?.scrollIntoView({ block: "center", behavior: "instant" });
  field?.focus({ preventScroll: true });
}
export function AccessHubHeaderControls() {
  const { open } = useMenu();
  if (open) return null;
  return <div className="fx-header-right-controls fx-ah-header-controls">
    <FxChat />
    <button type="button" className="fx-telegram-launch fx-ah-profile-button"
      aria-label="Telegram identity" title="Telegram identity" onClick={focusAccessIdentity}>
      <img src="/assets/room-priv-user-lock.webp" alt="" aria-hidden="true" />
    </button>
    <MenuButton />
  </div>;
}
export function AccessHubMenu() {
  const { close } = useMenu();
  return <MenuOverlay>
    <MenuGate inlineCode embeddedChooser forceOpen onRequestClose={close}>
      <span role="status">ACCESS GRANTED...</span>
    </MenuGate>
  </MenuOverlay>;
}
