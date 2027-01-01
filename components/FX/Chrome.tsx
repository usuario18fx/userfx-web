"use client";
import ExploreRoom from "./ExploreRoom";
import VideoAccess from "./VideoAccess";
import "./MenuUnified.css";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NAV } from "@/lib/content";
import { EASE } from "@/lib/motion";
import { AdminModeSwitch, useAdminMode } from "@/components/PrivateRoom/PR-AdminMode";
import { jumpToPosition, setSmoothScroll, travelToPosition } from "./Motion";
import FxChat from "./FxChat";
import { journeyTop, journeyActive, journeyNav } from "./journeyNavigation";

const Context = createContext({ open: false, faq: false, toggle: () => {}, close: () => {} });
export function useMenu() {
  return useContext(Context);
}
export function MenuProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [faq, setFaq] = useState(false);
  useEffect(() => {
    const openSection = () => {
      const hash = window.location.hash;
      if (hash !== "#faq" && hash !== "#explore") return;
      setFaq(hash === "#faq");
      setOpen(true);
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    };
    openSection();
    window.addEventListener("hashchange", openSection);
    return () => window.removeEventListener("hashchange", openSection);
  }, []);
  // FX_PROFILE_HEADER_V16: landing navigation from the standalone AccessHub.
  useEffect(() => {
    if (window.location.pathname !== "/") return;
    const url = new URL(window.location.href);
    const id = url.searchParams.get("fxnav");
    if (!id || !NAV.some(item => item.id === id)) return;
    let done = false;
    let frame = 0;
    const navigate = () => {
      if (done) return;
      const root = document.querySelector('[data-fx-journey][data-ready="true"]');
      if (!root) return;
      if (id === "access") {
        if (!centerPrivateAccessCard()) return;
      } else {
        const top = id === "home" ? 0 : journeyTop(id);
        if (top === null) return;
        jumpToPosition(top);
      }
      done = true;
      url.searchParams.delete("fxnav");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(navigate); };
    window.addEventListener("fx:journey-change", schedule);
    schedule();
    return () => { cancelAnimationFrame(frame); window.removeEventListener("fx:journey-change", schedule); };
  }, []);

  useEffect(() => {
    const previous = document.body.dataset.locked;
    document.body.dataset.locked = String(open);
    setSmoothScroll(!open);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) setOpen(false);
    };
    if (open) window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      setSmoothScroll(true);
      if (previous === undefined) delete document.body.dataset.locked;
      else document.body.dataset.locked = previous;
    };
  }, [open]);
  return (
    <Context.Provider value={{ open, faq, toggle: () => { if (!open) setFaq(false); setOpen((v) => !v); }, close: () => setOpen(false) }}>
      {children}
    </Context.Provider>
         );
         }
export function Brand({ style }: { style?: CSSProperties }) {
  const admin = useAdminMode();
  return (
        <div className="flex items-center gap-3" style={style}>
        <button type="button" className="fx-brand flex items-center gap-2" aria-label="UserFX · PRIV ROOM · User/Admin" onClick={() => { if (!admin.revealSwitch()) { if (window.location.pathname !== "/") window.location.assign("/"); else window.location.hash = "#/"; } }}>
        <img src="/assets/userfx-logo-sin.png" alt="" width={32} height={26} className="object-contain" onError={(event) => { const img = event.currentTarget; if (img.dataset.fxLogoFallback !== "1") { img.dataset.fxLogoFallback = "1"; img.src = "/logoFX.png"; } else { img.style.display = "none"; } }} />
        <span className="font-wide text-[10px] uppercase tracking-[-.06em]">
         USER FX
        </span>
        </button>
        <AdminModeSwitch />
        </div>
         );
         }
export function MenuButton({ className = "" }: { className?: string; width?: string; gap?: string }) {
  const { open, toggle } = useMenu();
  return (
    <button type="button" onClick={toggle} className={`fx-telegram-launch fx-menu-button shrink-0 ${className}`} data-open={open ? "true" : "false"} aria-label={open ? "Close Explore & Access" : "Explore & Access · Questions"} title={open ? "Close Explore & Access" : "Explore & Access · Questions"} aria-expanded={open} aria-controls="site-menu" style={{ display: "inline-grid", placeItems: "center", width: 46, height: 32, minWidth: 46, flex: "0 0 46px", padding: 0, border: "1px solid rgba(45,190,255,.65)", borderRadius: 8, background: "linear-gradient(145deg, #007bd5 0%, #073a83 42%, #061b42 70%, #087eae 100%)", boxShadow: "inset 0 1px 0 rgba(145,233,255,.36), inset 0 -2px 0 rgba(0,6,40,.7), 0 0 0 1px rgba(0,52,108,.55)" }}>
      <svg className="fx-q-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {open ? <path d="M6 6l12 12M18 6 6 18" /> : <><circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.8 2.4C12.5 12.3 12 12.5 12 14m0 3h.01"/></>}
      </svg>
    </button>
  );
}
export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    const read = () => {
      const horizontal = journeyActive();
      if (horizontal) { setActive(journeyNav(horizontal)); return; }
      const line = window.innerHeight / 3;
      let current = ids[0];
      for (const section of sections)
        if (section.getBoundingClientRect().top <= line) current = section.id;
      setActive(current);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("fx:journey-change", read);
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("fx:journey-change", read);
      window.removeEventListener("resize", read);
    };
  }, [ids]);
  return active;
}
/* Altura del header fijo: h-16 = 64px. Debe coincidir con --fx-nav-h en ScrollStory.css */
// FX_ACCESS_CARD_CENTERED_V1
function centerPrivateAccessCard(): boolean {
  const horizontal = journeyTop("fx-access-modal");
  if (horizontal !== null) { travelToPosition(horizontal); return true; }
  const card = document.querySelector<HTMLElement>(".fx-code-access-panel");
  if (!card) return false;
  const headerHeight = document.querySelector<HTMLElement>("header.fixed")?.getBoundingClientRect().height ?? 64;
  const bounds = card.getBoundingClientRect();
  const remainingHeight = window.innerHeight - headerHeight - bounds.height;
  const inset = remainingHeight > 0 ? remainingHeight / 2 : 12;
  const top = window.scrollY + bounds.top - headerHeight - inset;
  travelToPosition(top, 1.15);
  return true;
}
export function StickyHeader({ active, onOpenTelegram }: { active: string; onOpenTelegram: () => void }) {
  const { open } = useMenu();
  return (
                <AnimatePresence>
                 {!open && (
                <motion.header initial={{ y: "-100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} transition={{ duration: 0.5, ease: EASE }} className="fixed inset-x-0 top-0 z-40 border-b border-ink/10 bg-sky/85 backdrop-blur-xl">
                <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-6 md:px-10">
                <Brand />
                <nav aria-label="Main navigation" className="fx-primary-links">
                  {NAV.map((item) => (
                <a key={item.id} href={`#${item.id}`} onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  if (item.id === "access" && centerPrivateAccessCard()) { event.preventDefault(); return; }
                  const top = item.id === "home" ? 0 : journeyTop(item.id);
                  if (top !== null) { event.preventDefault(); travelToPosition(top, 1.15); }
                }} aria-current={active === item.id ? "page" : undefined} className={`group relative py-1 font-display text-xs transition-all duration-300 hover:opacity-100 ${active === item.id ? "text-gold opacity-100" : "opacity-40"}`}>
                  {item.label}
                <span aria-hidden="true" className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-gold transition-transform duration-300 ease-out group-hover:scale-x-100 ${active === item.id ? "scale-x-100" : "scale-x-0"}`}/>
                </a>
              ))}
            </nav>
            <div className="fx-header-right-controls flex items-center">
              <FxChat />
              <VideoAccess onEnter={onOpenTelegram} />
              <MenuButton />
            </div>
          </div>
        </motion.header>
      )}
    </AnimatePresence>
  );
}
const panel = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: 0.4, ease: EASE, staggerChildren: 0.05, delayChildren: 0.12 },
  },
  exit: { opacity: 0, transition: { duration: 0.28, ease: EASE, when: "afterChildren" as const } },
};
export function MenuOverlay({ children }: { children?: ReactNode }) {
  const { open, close, faq } = useMenu();
  const ref = useRef<HTMLDivElement>(null);
  const navigateToSection = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    if (window.location.pathname !== "/") {
      close();
      window.location.assign(`/?fxnav=${encodeURIComponent(id)}`);
      return;
    }
    const target = document.getElementById(id);
    close();
    if (id === "home") { jumpToPosition(0); return; }
    if (!target && journeyTop(id) === null) return;
    window.requestAnimationFrame(() => {
      if (id === "access" && centerPrivateAccessCard()) return;
      const horizontal = journeyTop(id);
      if (horizontal !== null) { jumpToPosition(horizontal); return; }
      if (!target) return;
      jumpToPosition(target.getBoundingClientRect().top + window.scrollY - 72);
    });
  };

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() =>
      ref.current?.focus({ preventScroll: true }),
    );
    return () => {
      cancelAnimationFrame(frame);
      previous?.focus();
    };
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Explore & Access" id="site-menu" data-lenis-prevent className="fx-menu-scroll fixed inset-0 z-[90] flex h-[100dvh] flex-col" variants={panel} initial="hidden" animate="show" exit="exit" onKeyDown={(e) => { if (e.key !== "Tab") return; const nodes = Array.from( ref.current?.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex='0']") ?? [], ).filter(node => node.getClientRects().length && getComputedStyle(node).visibility !== "hidden" && !node.closest("[inert]")); const first = nodes[0], last = nodes.at(-1); if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last?.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); } }}>
          <div className="fx-room-toolbar">
            <Brand />
            <span className="fx-room-name">Explore &amp; Access</span>
            <div className="fx-header-right-controls flex shrink-0 items-center">
              <FxChat />
              <VideoAccess onEnter={() => {
                close();
                if (window.location.pathname === "/access") window.location.hash = "plans";
                else window.location.assign("/access#plans");
              }} />
              <MenuButton />
            </div>
          </div>
          <ExploreRoom faq={faq} navigation={
            <nav aria-label="Site menu navigation">
              {NAV.map(item => (
                <a key={item.id} href={`#${item.id}`} onClick={(event) => navigateToSection(event, item.id)}>
                  {item.label}
                </a>
              ))}
            </nav>
          }>
            {children}
          </ExploreRoom>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
