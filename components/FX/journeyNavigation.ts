export function journeyTop(id: string): number | null {
  if (typeof document === "undefined") return null;
  const root = document.querySelector<HTMLElement>("[data-fx-journey][data-ready='true']");
  if (!root) return null;
  const marker = Array.from(root.querySelectorAll<HTMLElement>("[data-fx-journey-anchor]"))
    .find(el => el.dataset.fxJourneyAnchor === id);
  if (!marker) return null;
  const header = Number(root.dataset.headerHeight || 0);
  return marker.getBoundingClientRect().top + window.scrollY - header;
}
export function journeyActive(): string | null {
  if (typeof document === "undefined") return null;
  const root = document.querySelector<HTMLElement>("[data-fx-journey][data-ready='true']");
  if (!root) return null;
  const r = root.getBoundingClientRect();
  const header = Number(root.dataset.headerHeight || 0);
  return r.top <= header + 2 && r.bottom > header ? root.dataset.fxJourneyActive || "landing" : null;
}
export function journeyNav(id: string): string {
  if (id === "landing" || id === "crown-playground") return "home";
  if (id === "protocol") return "protocol";
  if (id === "spaces" || id === "fx-photo-2" || id === "fx-photo-3" || id === "fx-photo-4" || id === "rooms") return "spaces";
  return "access";
}
