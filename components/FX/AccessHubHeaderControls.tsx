"use client";
import { useEffect } from "react";
import VideoAccess from "./VideoAccess";
import dynamic from "next/dynamic";
import { MenuButton, MenuOverlay, useMenu } from "./Chrome";
import FxChat from "./FxChat";

const MenuGate = dynamic(() => import("../PrivateRoom/PR-DirectGate"), {
  ssr: false,
  loading: () => <div role="status" className="fx-menu-access-loading">PRIVATE ACCESS...</div>,
});
function focusPlans() {
  const plans = document.querySelector<HTMLElement>(".fx-ah-memberships");
  if (!plans) return;
  plans.scrollIntoView({ block: "nearest", behavior: "instant" });
  const first = plans.querySelector<HTMLButtonElement>(".fx-ah-prefix-select");
  first?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  first?.focus({ preventScroll: true });
}
export function AccessHubHeaderControls() {
  const { open } = useMenu();
  useEffect(() => {
    if (open || window.location.hash !== "#plans") return;
    const frame = requestAnimationFrame(focusPlans);
    return () => cancelAnimationFrame(frame);
  }, [open]);
  if (open) return null;
  return <div className="fx-header-right-controls fx-ah-header-controls">
    <FxChat />
    <VideoAccess onEnter={focusPlans} />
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
