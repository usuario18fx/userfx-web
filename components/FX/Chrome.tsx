"use client";
import FxGlbIcon from "./FxGlbIcon";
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
import { FX } from "@/lib/assets";
import { FAQS, NAV, BOT_URL } from "@/lib/content";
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
    const showQuestions = () => {
      if (window.location.hash !== "#faq") return;
      setFaq(true);
      setOpen(true);
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    };
    showQuestions();
    window.addEventListener("hashchange", showQuestions);
    return () => window.removeEventListener("hashchange", showQuestions);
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
        const top = journeyTop(id === "home" ? "landing" : id);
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
      if (e.key === "Escape") setOpen(false);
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
const row = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
  exit: { opacity: 0, y: 12, transition: { duration: 0.2, ease: EASE } },
};
const topics = [
  ["Get a code", "Code", "M14 10a5 5 0 1 0-3 4.6L18 22h4v-4h-3v-3h-3l-2.8-2.8M7 8h.1"],
  ["Album access", "Albums", "M3 5h18v15H3z M3 16l5-5 4 4 3-3 6 6 M15 9h.1"],
  ["Access period", "Time", "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2"],
  ["Code privacy", "Privacy", "M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M9 12l2 2 4-5"],
  ["Missing code", "Help", "M3 5h18v14H3z M3 6l9 7 9-7"],
] as const;
function ExploreAccess({ navigation, children }: { navigation: ReactNode; children?: ReactNode }) {
  const { faq } = useMenu();
  const [view, setView] = useState<"nav"|"code"|"faq">(faq ? "faq" : "nav");
  useEffect(() => { if (faq) setView("faq"); }, [faq]);
  const [active, setActive] = useState(0);
  const item = FAQS[active];
  const actions = [
    [BOT_URL, "Get my code"],
    ["/access", "View access options"],
    ["/access", "Compare plans"],
    ["/privacy", "Privacy policy"],
    ["https://t.me/User18fx", "Contact support"],
  ];
  const [href, label] = actions[active];
  return <div className="qx">
    <div className="qx-desk">
      <h2 className="qx-heading" id="explore-heading">Explore <span>&amp; Access</span></h2>
      <div className="qx-crest">
        <FxGlbIcon src="/assets/logos.glb/fx-midnight.glb" interactive swayAmount={0.14} />
      </div>
      <div className="qx-side" role="group" aria-labelledby="explore-heading">
        <div className="qx-choices">
          <button type="button" aria-pressed={view==="nav"} aria-controls="qx-content" onClick={()=>setView("nav")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/></svg>Navigation
          </button>
          {children && <button type="button" aria-pressed={view==="code"} aria-controls="qx-content" onClick={()=>setView("code")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 1 1 10 0v3m-5 4v3"/></svg>Access code
          </button>}
          <button type="button" aria-expanded={view==="faq"} aria-controls="qx-list" onClick={()=>setView(view==="faq"?"nav":"faq")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.8 2.4Q12 12.6 12 14m0 3h.01"/></svg>Questions
            <svg className="qx-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
        </div>
        <div id="qx-list" hidden={view!=="faq"} className="qx-topics" role="group" aria-label="Topics">
        {topics.map(([name, short, path], i) => (
          <button key={name} type="button" aria-label={name} aria-pressed={i===active}
            aria-controls="qx-content" onClick={()=>setActive(i)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg>
            <span>{name}</span><small>{short}</small>
          </button>
        ))}
        </div>
      </div>
      <div id="qx-content">
        {view==="nav" ? <section className="qx-card fx-menu-unified" aria-label="Navigation">{navigation}</section>
          : view==="code" ? <div className="fx-menu-unified-access">{children}</div>
          : <section className="qx-card" aria-label="Questions">
        <div id="qx-answer" aria-live="polite" aria-atomic="true">
          <div key={active}>
            <div className="qx-count">0{active+1} <i/> {topics[active][0]}</div>
            <h2>{item.q}</h2>
            <p>{item.a}</p>
          </div>
        </div>
        <div className="qx-actions">
          <a href={href} {...(href.startsWith("https:") ? {target:"_blank",rel:"noopener noreferrer"} : {})}>{label} <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path transform="rotate(-45 12 12)" d="M3 12h17m-7-7 7 7-7 7"/></svg></a>
          <button type="button" onClick={()=>setActive((active+1)%FAQS.length)} aria-label="Next question">Next <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path transform="rotate(0 12 12)" d="M3 12h17m-7-7 7 7-7 7"/></svg></button>
        </div>
          </section>}
      </div>
    </div>
  </div>;
}

export function MenuOverlay({ children }: { children?: ReactNode }) {
  const { open, close } = useMenu();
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
      ref.current?.querySelector<HTMLButtonElement>(".qx-choices button[aria-pressed=true], .qx-choices button[aria-expanded=true]")?.focus({ preventScroll: true }),
    );
    return () => {
      cancelAnimationFrame(frame);
      previous?.focus();
    };
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div ref={ref} role="dialog" aria-modal="true" aria-label="Explore & Access" id="site-menu" data-lenis-prevent className="fx-menu-scroll fixed inset-0 z-[90] flex h-[100dvh] flex-col overflow-y-auto overscroll-y-contain bg-sky/98 px-6 backdrop-blur-2xl md:px-10" variants={panel} initial="hidden" animate="show" exit="exit" onKeyDown={(e) => { if (e.key !== "Tab") return; const nodes = Array.from( ref.current?.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex='0']") ?? [], ).filter(node => node.getClientRects().length); const first = nodes[0], last = nodes.at(-1); if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); } }}>
          <div className="mx-auto flex h-16 min-h-16 w-full max-w-[1440px] items-center justify-between gap-3">
            <Brand />
            <div className="fx-header-right-controls flex shrink-0 items-center">
              <FxChat />
              <VideoAccess />
              <MenuButton />
            </div>
          </div>
        <ExploreAccess navigation={
<nav className="mx-auto flex w-full max-w-[1200px] flex-none flex-col justify-center pt-[28px] pb-[18px]" aria-label="Site menu navigation">
            {NAV.map((item, i) => (
        <motion.a key={item.id}
                variants={row}
                href={`#${item.id}`}
                onClick={(event) => navigateToSection(event, item.id)}
                className="fx-question-nav-link">
                <span aria-hidden="true">0{i + 1}</span>
                {item.label}
              </motion.a>
            ))}
        </nav>
        }>{children}</ExploreAccess>
        </motion.div>
        )}
        </AnimatePresence>
  );
}