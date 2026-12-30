"use client";
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { PHOTO_IMAGES } from "@/lib/assets";
import { FAQS, BOT_URL } from "@/lib/content";

const topics = [
  ["Get a code", "Code", "M14 10a5 5 0 1 0-3 4.6L18 22h4v-4h-3v-3h-3l-2.8-2.8M7 8h.1"],
  ["Album access", "Albums", "M3 5h18v15H3z M3 16l5-5 4 4 3-3 6 6 M15 9h.1"],
  ["Access period", "Time", "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2"],
  ["Code privacy", "Privacy", "M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M9 12l2 2 4-5"],
  ["Missing code", "Help", "M3 5h18v14H3z M3 6l9 7 9-7"],
] as const;

function Questions() {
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
  return (
    <section className="qx" aria-label="Questions">
        <div id="qx-list" className="qx-topics" role="group" aria-label="Topics">
        {topics.map(([name, short, path], i) => (
          <button key={name} type="button" aria-label={name} aria-pressed={i===active}
            aria-controls="qx-answer" onClick={()=>setActive(i)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg>
            <span>{name}</span><small>{short}</small>
          </button>
        ))}
        </div>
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
    </section>
  );
}

type Panel = "gallery" | "code" | "faq";
type Props = { faq: boolean; navigation: ReactNode; children?: ReactNode };
const titles = { gallery: "Gallery", code: "Access code", faq: "Questions" };
const descriptions = ["At the picnic table", "Portrait at sunset", "Seated by the water", "On the lawn"];

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path transform={back ? "rotate(180 12 12)" : undefined} d="M3 12h17m-7-7 7 7-7 7" />
    </svg>
  );
}

export default function ExploreRoom({ faq, children, navigation }: Props) {
  const [panel, setPanel] = useState<Panel | null>(faq ? "faq" : null);
  const [photo, setPhoto] = useState(0);
  const [wall, setWall] = useState(false);
  const [failed, setFailed] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const start = useRef<number | null>(null);
  const show = (next: Panel, index = 0) => {
    opener.current = document.activeElement as HTMLElement;
    setPhoto(index);
    setFailed(false);
    setPanel(next);
  };
  const turn = (step: number) => {
    setFailed(false);
    setPhoto(i => (i + step + PHOTO_IMAGES.length) % PHOTO_IMAGES.length);
  };
  const swipe = (event: TouchEvent) => {
    if (start.current === null) return;
    const delta = event.changedTouches[0].clientX - start.current;
    start.current = null;
    if (Math.abs(delta) < 50) return;
    if (panel === "gallery") turn(delta < 0 ? 1 : -1);
    else if (!panel) setWall(delta < 0);
  };
  useEffect(() => { if (faq) setPanel("faq"); }, [faq]);
  useEffect(() => {
    if (panel) back.current?.focus({ preventScroll: true });
    else opener.current?.focus({ preventScroll: true });
  }, [panel]);

  return (
    <div className="fx-explore" data-panel={panel ?? "room"} onKeyDown={event => {
      if (event.key === "Escape" && panel && !event.defaultPrevented) {
        event.preventDefault();
        setPanel(null);
      }
      if (panel === "gallery" && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
        turn(event.key === "ArrowLeft" ? -1 : 1);
      }
    }}>
      <div className="fx-hall" data-wall={wall} inert={!!panel} onTouchStart={e => { start.current = e.touches[0].clientX; }} onTouchEnd={swipe}>
        <div className="fx-interior">
          <img className="fx-architecture" src="/assets/fx-private-gallery.webp?inside=1" alt="" fetchPriority="high" draggable={false} />
          <a className="fx-door" href="/#/private-room" aria-label="Enter My Room">
            <span className="fx-lintel">USER FX — PRIVATE ROOM</span>
            <span className="fx-door-label">
              My Room
              <i><Arrow /></i>
            </span>
          </a>
          <button className="fx-gallery-label" onClick={() => show("gallery")} aria-label="Open gallery">
            <span>Gallery</span>
          </button>
          <div className="fx-art" role="group" aria-label="Gallery">
            {PHOTO_IMAGES.map((src, i) => (
              <button key={src} type="button" aria-label={`Open photo ${i + 1} of ${PHOTO_IMAGES.length}`} onClick={() => show("gallery", i)}>
                <img src={src} alt="" draggable={false} />
              </button>
            ))}
          </div>
        </div>
        <div className="fx-zone" role="group" aria-label="Room view">
          <button type="button" aria-pressed={!wall} onClick={() => setWall(false)}>My Room</button>
          <button type="button" aria-pressed={wall} onClick={() => setWall(true)}>Gallery</button>
        </div>
      </div>
      <div className="fx-room-links" inert={!!panel}>
        {navigation}
        <div className="fx-room-tools">
          {children && (
            <button type="button" onClick={() => show("code")}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="4" y="10" width="16" height="11" rx="3"/>
                <path d="M7 10V7a5 5 0 1 1 10 0v3m-5 4v3"/>
              </svg>
              Access code
            </button>
          )}
          <button type="button" onClick={() => show("faq")}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9"/>
              <path d="M9 9a3 3 0 1 1 4.8 2.4Q12 12.6 12 14m0 3h.01"/>
            </svg>
            Questions
          </button>
        </div>
      </div>
      {panel && (
        <div className="fx-room-pane">
          <section className="fx-pane-inner" aria-labelledby="fx-pane-title">
            <div className="fx-pane-top">
              <button ref={back} type="button" onClick={() => setPanel(null)} aria-label="Back to Explore & Access">
                <Arrow back />
              </button>
              <h2 id="fx-pane-title">{titles[panel]}</h2>
              {panel === "gallery" && <span aria-live="polite">0{photo + 1} / 0{PHOTO_IMAGES.length}</span>}
            </div>
            {panel === "gallery" ? (
              <div className="fx-photo-view" onTouchStart={e => { start.current = e.touches[0].clientX; }} onTouchEnd={swipe}>
                <button type="button" aria-label="Previous photo" onClick={() => turn(-1)}><Arrow back /></button>
                {failed ? <p role="status">Photo unavailable</p> : <img key={photo} src={PHOTO_IMAGES[photo]} alt={descriptions[photo]} onError={() => setFailed(true)} />}
                <button type="button" aria-label="Next photo" onClick={() => turn(1)}><Arrow /></button>
              </div>
            ) : panel === "code" ? (
              <div className="fx-menu-unified-access">{children}</div>
            ) : (
              <Questions />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
