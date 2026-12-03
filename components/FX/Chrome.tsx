"use client";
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
import { FX } from "@/lib/assets";
import { NAV, ENTER_URL } from "@/lib/content";
import { EASE } from "@/lib/motion";
import { AdminModeSwitch, useAdminMode } from "@/components/PrivateRoom/PR-AdminMode";
import { acquireScrollLock, sectionTop, jumpToPosition } from "./Motion";
import FxChat from "./FxChat";
import FXHoverText from "./FXHoverText";

const Context = createContext({ open: false, toggle: () => {}, close: () => {} });
export function useMenu() {
  return useContext(Context);
}
export function MenuProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const closeMenu = () => setOpen(false);
    window.addEventListener("fx:close-menu", closeMenu);
    return () => window.removeEventListener("fx:close-menu", closeMenu);
  }, []);
  useEffect(() => {
    if (!open) return;
    const release = acquireScrollLock();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      release();
    };
  }, [open]);
  return (
    <Context.Provider value={{ open, toggle: () => setOpen((v) => !v), close: () => setOpen(false) }}>
      {children}
    </Context.Provider>
         );
         }
export function Brand({ style }: { style?: CSSProperties }) {
  const admin = useAdminMode();
  return (
        <div className="flex items-center gap-3" style={style}>
        <button type="button" className="fx-brand flex items-center gap-2" aria-label="UserFX · PRIV ROOM · User/Admin" onClick={() => { if (!admin.revealSwitch()) window.location.hash = "#/"; }}>
        <img src={FX.logo} alt="" width={32} height={26} className="object-contain" onError={(event) => { const img = event.currentTarget; if (img.dataset.fxLogoFallback !== "1") { img.dataset.fxLogoFallback = "1"; img.src = "/logoFX.png"; } else { img.style.display = "none"; } }} />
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
    <button type="button" onClick={toggle} className={`fx-telegram-launch fx-menu-button shrink-0 ${className}`} data-open={open ? "true" : "false"} aria-label={open ? "Close menu" : "Open menu"} title={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="site-menu" style={{ display: "inline-grid", placeItems: "center", width: 46, height: 32, minWidth: 46, flex: "0 0 46px", padding: 0, border: "1px solid rgba(45,190,255,.65)", borderRadius: 8, background: "linear-gradient(145deg, #007bd5 0%, #073a83 42%, #061b42 70%, #087eae 100%)", boxShadow: "inset 0 1px 0 rgba(145,233,255,.36), inset 0 -2px 0 rgba(0,6,40,.7), 0 0 0 1px rgba(0,52,108,.55)" }}>
      <span className="fx-menu-glyph" aria-hidden="true" style={{ position: "relative", display: "block", width: 24, height: 24 }}>
        <motion.span className="fx-menu-line fx-menu-line--top" style={{ position: "absolute", left: 2, top: 7, width: 20, height: 2, borderRadius: 2, background: "#e6f8ff" }} initial={false} animate={open ? { rotate: 45, y: 4 } : { rotate: 0, y: 0 }} transition={{ duration: 0.28, ease: EASE }} />
        <motion.span className="fx-menu-line fx-menu-line--bottom" style={{ position: "absolute", left: 2, top: 15, width: 20, height: 2, borderRadius: 2, background: "#e6f8ff" }} initial={false} animate={open ? { rotate: -45, y: -4 } : { rotate: 0, y: 0 }} transition={{ duration: 0.28, ease: EASE }} />
      </span>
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
      const line = window.innerHeight / 3;
      let current = ids[0];
      for (const section of sections)
        if (section.getBoundingClientRect().top <= line) current = section.id;
      setActive(current);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [ids]);
  return active;
}
/* Altura del header fijo: h-16 = 64px. Debe coincidir con --fx-nav-h en ScrollStory.css */
export function StickyHeader({ active, onOpenTelegram }: { active: string; onOpenTelegram: () => void }) {
  const { open } = useMenu();
  return (
                <AnimatePresence>
                 {!open && (
                <motion.header initial={{ y: "-100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} transition={{ duration: 0.5, ease: EASE }} className="fx-site-header fixed inset-x-0 top-0 z-40 border-b border-ink/10 bg-sky/85 backdrop-blur-xl">
                <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-6 md:px-10">
                <Brand />
                <nav aria-label="Main navigation" className="hidden items-center gap-10 md:flex">
                  {NAV.map((item) => (
                <a key={item.id} href={`#${item.id}`} onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; const target = document.getElementById(item.id); if (!target) return; event.preventDefault(); jumpToPosition(item.id === "home" ? 0 : sectionTop(target)); }} aria-current={active === item.id ? "page" : undefined} className={`group relative py-1 font-display text-xs transition-all duration-300 hover:opacity-100 ${active === item.id ? "text-gold opacity-100" : "opacity-40"}`}>
                  <FXHoverText>{item.label}</FXHoverText>
                <span aria-hidden="true" className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-gold transition-transform duration-300 ease-out group-hover:scale-x-100 ${active === item.id ? "scale-x-100" : "scale-x-0"}`}/>
                </a>
              ))}
            </nav>
            <div className="fx-header-right-controls flex items-center">
              <FxChat />
              <button type="button" className="fx-telegram-launch" aria-label="Verify Telegram username" title="Telegram identity" onClick={onOpenTelegram}>
                <img src="/assets/room-priv-user-lock.webp" alt="" aria-hidden="true" />
              </button>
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
const row = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
  exit: { opacity: 0, y: 12, transition: { duration: 0.2, ease: EASE } },
};
export function MenuOverlay({ children }: { children?: ReactNode }) {
  const { open, close } = useMenu();
  const ref = useRef<HTMLDivElement>(null);
  const pendingSection = useRef<string | null>(null);
  const navigateToSection = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    pendingSection.current = id;
    close();
  };
  // Close first and release the background lock before measuring the page.
  // Focus restoration must not jump the page back to the header.
  useEffect(() => {
    if (open) {
      const previous = document.activeElement as HTMLElement | null;
      const frame = requestAnimationFrame(() =>
        ref.current?.querySelector<HTMLAnchorElement>("nav a")?.focus({ preventScroll: true }),
      );
      return () => {
        cancelAnimationFrame(frame);
        if (!pendingSection.current && previous?.isConnected) previous.focus({ preventScroll: true });
      };
    }
    const id = pendingSection.current;
    if (!id) return;
    const frame = requestAnimationFrame(() => {
      pendingSection.current = null;
      const target = document.getElementById(id);
      if (target) jumpToPosition(id === "home" ? 0 : sectionTop(target));
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const onMenuLink = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const href = event.target.closest("a[href]")?.getAttribute("href");
    if (!href || !href.startsWith("#")) return;
    if (href.startsWith("#/")) { close(); return; }
    const id = href.slice(1);
    if (!id || !document.getElementById(id)) return;
    event.preventDefault();
    pendingSection.current = id;
    close();
  };
  return (
    <>
      {open && (
        <motion.div ref={ref} role="dialog" aria-modal="true" aria-label="Site menu" id="site-menu" onClick={onMenuLink} data-lenis-prevent data-lenis-prevent-wheel data-lenis-prevent-touch className="fx-menu-scroll fixed inset-0 z-[90] flex h-[100dvh] flex-col overflow-y-auto overscroll-y-contain bg-sky/98 px-6 backdrop-blur-2xl md:px-10" variants={panel} initial="hidden" animate="show" exit="exit" onKeyDown={(e) => { if (e.key !== "Tab") return; const nodes = Array.from( ref.current?.querySelectorAll<HTMLElement>("a[href],button:not([disabled])") ?? [], ); const first = nodes[0], last = nodes.at(-1); if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); } }}>
          <div className="mx-auto flex h-16 min-h-16 w-full max-w-[1440px] items-center justify-between gap-3">
            <Brand />
            <div className="fx-header-right-controls flex shrink-0 items-center">
              <FxChat />
              <a href={ENTER_URL} onClick={close} aria-label="Enter ROOM PRIV" title="ROOM PRIV" className="fx-telegram-launch shrink-0">
                <img src="/assets/room-priv-user-lock.webp" alt="" aria-hidden="true" />
              </a>
              <MenuButton />
            </div>
          </div>
        <nav className="mx-auto flex w-full max-w-[1200px] flex-none flex-col justify-center pt-[28px] pb-[18px]" aria-label="Site menu navigation">
            {NAV.map((item, i) => (
        <motion.a key={item.id}
                variants={row}
                href={`#${item.id}`}
                onClick={(event) => navigateToSection(event, item.id)}
                className="group relative flex items-center justify-between overflow-hidden border-b border-white/15 py-[20px] md:py-[24px]">
                {/* línea dorada que barre la fila en hover / foco */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-gold transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100" />
        <span className="font-display text-[13vw] font-semibold uppercase leading-[.9] tracking-[-.03em] text-white/60 transition-all duration-300 group-hover:translate-x-3 group-hover:text-gold group-focus-visible:text-gold md:text-[7vw]">
                  <FXHoverText>{item.label}</FXHoverText>
        </span>
{/* número grande: contorno dorado, se rellena en hover */}
        <span aria-hidden="true" className="select-none text-[72px] font-light leading-none tracking-[-.08em] text-transparent transition-all duration-300 [-webkit-text-stroke:1px_rgba(206,182,123,.55)] group-hover:-translate-y-1 group-hover:text-gold/90 group-focus-visible:text-gold/90 md:text-[140px]">
                  0{i + 1}
        </span>
        </motion.a>
            ))}
        </nav>
         {children ? <div className="w-full pt-10">
         {children}
        </div> : null}
        </motion.div>
        )}
        </>
  );
}