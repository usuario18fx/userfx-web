/* FX_PROFILE_RESPONSIVE_V12 */
/* FX_ACCESS_BOT_INBOX_V1 */
"use client";
// FX_ACCESS_HUB_FULLSCREEN_V1: full viewport, real backend checks only.
// FX_ACCESS_MANIFESTO_V5: ghost numerals, hairline dividers, image reveals from right on hover.
import { CrownRoseIcon, VideoCallIcon } from "./AccessIcons";
import RobotGuide from "./RobotInput";
import AccessHubVideo from "./AccessHubVideo";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ClipboardEvent,
} from "react";
import { FX } from "@/lib/assets";
import { PLAN_DAYS, PLAN_STARS, PLAN_SESSION_LABELS } from "@/lib/access-plans.js";
import "./AccessHub.css";
import { MenuProvider } from "./Chrome";
import { AccessHubHeaderControls, AccessHubMenu } from "./AccessHubHeaderControls";
const PLANS = [
  { id: "basic",
    name: "BASIC",
    numeral: "01",
    prefix: "BSIC",
    emblem: FX.basic,
    stars: PLAN_STARS.basic,
    days: PLAN_DAYS.basic,
    session: PLAN_SESSION_LABELS.basic,
    description: "Your first private collection.",
    cta: "BEGIN",
  },
  { id: "pro",
    name: "PRO",
    numeral: "02",
    prefix: "PRX0",
    emblem: FX.pro,
    stars: PLAN_STARS.pro,
    days: PLAN_DAYS.pro,
    session: PLAN_SESSION_LABELS.pro,
    description: "More room for your moment.",
    cta: "ASCEND",
  },
  { id: "vip",
    name: "VIP",
    numeral: "03",
    prefix: "VIPX",
    emblem: FX.vip,
    stars: PLAN_STARS.vip,
    days: PLAN_DAYS.vip,
    session: PLAN_SESSION_LABELS.vip,
    description: "The full VIP collection.",
    cta: "ENTER",
  },
] as const;
type PaidPrefix = (typeof PLANS)[number]["prefix"];
type AccessInboxNotice = {
  code: string;
  prefix: PaidPrefix;
  planId: "basic" | "pro" | "vip";
  stars: number | null;
  createdAt: string;
};
type AccessInboxPayload = {
  ok?: boolean;
  linked?: boolean;
  items?: AccessInboxNotice[];
  error?: string;
};
const BOT_LINK_TERMS = "2026-11-08-v1";
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{4}$/;
const USERNAME_PATTERN = /^[A-Za-z0-9_]{5,32}$/;
const MAX_ATTEMPTS = 5;
function getErrorMessage(value: unknown, fallback: string) {
  return value instanceof Error && value.message ? value.message : fallback;
}
function openRoom(code: string, planId?: string) {
  try {
    sessionStorage.setItem("vault_unlocked", "true");
    sessionStorage.setItem("userfx_access_code", code);
    if (planId) sessionStorage.setItem("vault_plan", planId);
    localStorage.setItem("vault_saved_code", code);
  } catch {
    /* Storage can be unavailable in private browsers. */
  }
  window.location.assign("/#/private-room");
  }
export default function AccessHub() {
  const [checkingSession, setCheckingSession] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(() => controller.abort(), 6000);
    async function resumeSession() {
      try {
        const response = await fetch("/api/access-session", {
          method: "GET", credentials: "same-origin", cache: "no-store",
          signal: controller.signal,
        });
        const session = response.ok ? await response.json() : null;
        if (!active) return;
        if (session?.authenticated === true) {
          window.location.replace("/#/private-room");
          return;
        }
      } catch {
        // The sign-in form remains available if the session check fails.
      } finally {
        window.clearTimeout(timer);
      }
      if (active) setCheckingSession(false);
    }
    void resumeSession();
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);
  if (checkingSession) return (
    <main role="status" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "#05090e", color: "#55e5ed" }}>
      CHECKING SESSION…
    </main>
  );
  return <MenuProvider><AccessHubContent /><AccessHubMenu /></MenuProvider>;
}
function AccessHubContent() {
  const usernameRef = useRef<HTMLInputElement>(null);
  const specialInputRef = useRef<HTMLInputElement>(null);
  const [robotAtSpecialCode, setRobotAtSpecialCode] = useState(false);
  const [robotJumpFrom, setRobotJumpFrom] = useState<{ x: number; y: number }>();
  const [username, setUsername] = useState("");
  const [identityOk, setIdentityOk] = useState(false);
  const [identityBusy, setIdentityBusy] = useState(false);
  const [identityMessage, setIdentityMessage] = useState("");
  const [specialSuffix, setSpecialSuffix] = useState("");
  const [specialBusy, setSpecialBusy] = useState(false);
  const [specialMessage, setSpecialMessage] = useState("");
  const [prefix, setPrefix] = useState<PaidPrefix | "SPCL">("BSIC");
  const [fxInlineUser, setFxInlineUser] = useState<string | null>(null);
  const [suffix, setSuffix] = useState("");
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [attempts, setAttempts] = useState(0);
  const paidInputRef = useRef<HTMLInputElement>(null);
  const promotionsRef = useRef<HTMLElement>(null);

  function movePromotions(direction: number) {
    const el = promotionsRef.current;
    if (!el) return;
    const width = el.firstElementChild?.getBoundingClientRect().width || el.clientWidth;
    el.scrollBy({
      left: direction * (width + 12),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
  }
  const [botLinked, setBotLinked] = useState(false);
  const [botItems, setBotItems] = useState<AccessInboxNotice[]>([]);
  const [botConnectOpen, setBotConnectOpen] = useState(false);
  const [botLinkCode, setBotLinkCode] = useState("");
  const [botConsent, setBotConsent] = useState(false);
  const [botLinkBusy, setBotLinkBusy] = useState(false);
  const [botError, setBotError] = useState("");
  const [botNewMessage, setBotNewMessage] = useState(false);
  const lastBotCodeRef = useRef("");
  useEffect(() => {
    try {
      const saved = (localStorage.getItem("userfx_telegram_username") || "").replace(/^@+/, "");
      if (USERNAME_PATTERN.test(saved)) setUsername(saved);
    } catch {
      /* Private storage is optional. */
  }}, []);
  const loadBotInbox = useCallback(async () => {
    const response = await fetch("/api/access-inbox", {
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    const result = (await response.json().catch(() => ({}))) as AccessInboxPayload;
    if (!response.ok || !result.ok) throw new Error(result.error || "Bot inbox unavailable");
    const linked = result.linked === true;
    const items = linked && Array.isArray(result.items) ? result.items : [];
    setBotLinked(linked);
    setBotItems(items);
    if (linked) setBotError("");
    const current = items[0]?.code || "";
    if (current && current !== lastBotCodeRef.current) setBotNewMessage(true);
    lastBotCodeRef.current = current;
  }, []);
  useEffect(() => {
    let mounted = true;
    const check = () => {
      if (!mounted || document.hidden) return;
      void loadBotInbox().catch(() => {
// Do not invent a delivery confirmation when offline.
    });
    };
    check();
    const timer = window.setInterval(check, 8000);
    document.addEventListener("visibilitychange", check);
    return () => {
      mounted = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
  };
  }, [loadBotInbox]);
  async function connectBotInbox(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!botConsent || botLinkBusy) return;
    const normalized = botLinkCode.trim().toUpperCase();
    if (!/^FXCHAT-[A-F0-9]{20}$/.test(normalized)) {
      setBotError("ENTER THE ONE-TIME FXCHAT CODE FROM TELEGRAM");
      return;
    }
    setBotLinkBusy(true);
    setBotError("");
    try {
      const response = await fetch("/api/fx-chat", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action: "link",
          code: normalized,
          accepted: true,
          termsVersion: BOT_LINK_TERMS,
    }),});
      const data = (await response.json().catch(() => ({}))) as {
        linked?: boolean;
        error?: string;
    };
      if (!response.ok || !data.linked) throw new Error(data.error || "COULD NOT LINK TELEGRAM");
      setBotLinkCode("");
      setBotConnectOpen(false);
      await loadBotInbox();
    } catch (error) {
      setBotError(getErrorMessage(error, "LINK UNAVAILABLE · TRY AGAIN"));
    } finally {
      setBotLinkBusy(false);
    }}
  function useBotCode(item: AccessInboxNotice) {
    const match = item.code.match(/^(BSIC|PRX0|VIPX)-([A-HJ-NP-Z2-9]{4})$/);
    if (!match) return;
    setPrefix(match[1] as PaidPrefix);
    setSuffix(match[2]);
    setCodeError("");
    setBotNewMessage(false);
    paidInputRef.current?.focus();
  }
  async function copyBotCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setBotNewMessage(false);
    } catch {
      setBotError("COPY UNAVAILABLE · TAP USE TO FILL YOUR CODE");
    }}
  const pickPlan = (value: PaidPrefix) => {
    setPrefix(value);
    setSuffix("");
    setCodeError("");
    paidInputRef.current?.focus();
  };
  function pastePaidCode(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").trim().toUpperCase().replace(/\s+/g, "");
    const match = pasted.match(/^(BSIC|PRX0|VIPX|SPCL)-?([A-HJ-NP-Z2-9]{4})$/);
    if (!match) return;
    event.preventDefault();
    setPrefix(match[1] as PaidPrefix);
    setSuffix(match[2]);
    setCodeError("");
  }
  function jumpToCode() {
    if (robotAtSpecialCode) return;
    const robot = usernameRef.current?.parentElement?.querySelector("[data-fx-robot-guide]");
    const position = robot?.getBoundingClientRect();
    setRobotJumpFrom(position ? { x: position.left, y: position.top } : undefined);
    setRobotAtSpecialCode(true);
  }

  async function submitTelegram(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (identityBusy || identityOk) return;
    const clean = username.trim().replace(/^@+/, "");
    if (!USERNAME_PATTERN.test(clean)) {
      setIdentityMessage("ENTER A VALID TELEGRAM USERNAME (5–32 CHARACTERS)");
      setIdentityOk(false);
      return;
    }
    jumpToCode();
    setIdentityOk(false);
    setIdentityBusy(true);
    setIdentityMessage("CHECKING TELEGRAM USERNAME…");
    try {
      const response = await fetch(
        `/api/telegram-eligibility?username=${encodeURIComponent("@" + clean)}`,
        {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          headers: { Accept: "application/json" },
    },);
      const result: { eligible?: boolean; username?: string; error?: string } = await response
        .json()
        .catch(() => ({}));
      if (!response.ok || result.eligible !== true)
        throw new Error(result.error || "USERNAME IS NOT ACTIVE IN TELEGRAMFX");
      const returned = String(result.username || "@" + clean).replace(/^@+/, "");
      const verified = USERNAME_PATTERN.test(returned) ? returned : clean;
      setUsername(verified);
      setIdentityOk(true);
      setIdentityMessage("USERNAME CHECKED · AN SPCL CODE IS REQUIRED TO SIGN IN");
      try {
        localStorage.setItem("userfx_telegram_username", "@" + verified);
      } catch {
        /* Optional */
      }
    } catch (error) {
      setIdentityOk(false);
      setRobotAtSpecialCode(false);
      setRobotJumpFrom(undefined);
      setIdentityMessage(getErrorMessage(error, "TELEGRAM VERIFICATION UNAVAILABLE"));
    } finally {
      setIdentityBusy(false);
    }}
  async function submitSpecial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!identityOk || specialBusy) return;
    const clean = username.trim().replace(/^@+/, "");
    const part = specialSuffix.trim().toUpperCase();
    if (!USERNAME_PATTERN.test(clean) || !CODE_PATTERN.test(part)) {
      setSpecialMessage("ENTER YOUR COMPLETE SPCL CODE");
      return;
    }
    setSpecialBusy(true);
    setSpecialMessage("");
    try {
      const res = await fetch("/api/identity", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ username: "@" + clean, code: `SPCL-${part}` }),
      });
      const data: { verified?: boolean; error?: string } = await res.json().catch(() => ({}));
      if (!res.ok || data.verified !== true)
        throw new Error(data.error || "SPCL VERIFICATION FAILED");
      const sessionRes = await fetch("/api/access-session", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const session: { authenticated?: boolean; error?: string } = await sessionRes
        .json()
        .catch(() => ({}));
      if (!sessionRes.ok || session.authenticated !== true)
        throw new Error(session.error || "PRIVATE SESSION COULD NOT BE CREATED");
      openRoom(`SPCL-${part}`, "vip");
    } catch (error) {
      setSpecialMessage(getErrorMessage(error, "SIGN-IN UNAVAILABLE"));
    } finally {
      setSpecialBusy(false);
    }}
  async function submitPaidCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (codeBusy || attempts >= MAX_ATTEMPTS) return;
    const part = suffix.trim().toUpperCase();
    if (!CODE_PATTERN.test(part)) {
      setCodeError("ENTER YOUR 4-CHARACTER CODE");
      return;
    }
    setCodeBusy(true);
    setCodeError("");
    try {
      if (prefix === "SPCL") {
        const clean = (fxInlineUser ?? username).trim().replace(/^@+/, "");
        if (!USERNAME_PATTERN.test(clean)) {
          setCodeError("ENTER YOUR TELEGRAM USERNAME");
          return;
        }
        const code = "SPCL-" + part;
        const auth = await fetch("/api/identity", {
          method: "POST", credentials: "same-origin", cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: "@" + clean, code }),
        });
        const result = await auth.json().catch(() => ({}));
        if (!auth.ok || result.verified !== true) throw new Error(result.error || "SPCL VERIFICATION FAILED");
        const session = await fetch("/api/access-session", {
          method: "POST", credentials: "same-origin", cache: "no-store",
          headers: { Accept: "application/json" },
        });
        const data = await session.json().catch(() => ({}));
        if (!session.ok || data.authenticated !== true) throw new Error(data.error || "SESSION NOT CONFIRMED");
        openRoom(code, "vip");
        return;
      }
      const res = await fetch("/api/verify", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ prefix, suffix: part }),
      });
      const data: { ok?: boolean; planId?: string; error?: string } = await res
        .json()
        .catch(() => ({}));
      if (!res.ok || data.ok !== true) throw new Error(data.error || "ACCESS CODE NOT VALID");
      const sessionRes = await fetch("/api/access-session", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const session: { authenticated?: boolean; error?: string } = await sessionRes
        .json()
        .catch(() => ({}));
      if (!sessionRes.ok || session.authenticated !== true)
        throw new Error(session.error || "PRIVATE SESSION NOT CONFIRMED");
      openRoom(`${prefix}-${part}`, data.planId);
    } catch (error) {
      setAttempts((value) => value + 1);
      setSuffix("");
      setCodeError(getErrorMessage(error, "VERIFICATION UNAVAILABLE"));
    } finally {
      setCodeBusy(false);
    }}
  return (
    <main className="fx-ah-root fx-ah-manifesto fx-ah-app-v7 fx-ah-responsive-v12">
      {/* HEADER */}
      <header className="fx-ah-topbar">
        <a className="fx-ah-brand" href="/" aria-label="USER FX home">
          <img src={FX.logo} alt="" />
          <span>
USER FX
</span>
        </a>
        <span className="fx-ah-topbar-label">
ᴘʀɪᴠᴀᴛᴇ ᴀᴄᴄᴇꜱꜱ / ɪᴅᴇɴᴛɪᴛʏ
</span>
        <AccessHubHeaderControls />
      </header>
      {/* MAIN TWO-COLUMN LAYOUT */}
      <div className="fx-ah-split">
        {/* LEFT: MEMBERSHIPS — manifesto rows, ghost numerals, image reveals on hover */}
        
{/* RIGHT: PRIVATE IDENTITY */}
            <section data-fx-video-zone="" className="fx-ah-identity"    aria-labelledby="fx-ah-title">
            <AccessHubVideo />
            <div className="fx-ah-heading">
            <span className="fx-ah-eyebrow">
             USER FX / PRIVATE IDENTITY
            </span>
            <h1 id="fx-ah-title">
              YOUR PRIVATE 
            <em>
             ACCESS.<CrownRoseIcon className="fx-ah-crown-rose" />
            </em>
            </h1>
            <p>
              Verify your Telegram username to discover if you qualify for exclusive access and unlock all the benefits of the USER FX experience.
            </p>
            </div>
{/* TELEGRAM SIGN-IN */}
            <div data-fx-video-card="" className="fx-ah-telegram-zone">
            <div className="fx-ah-zone-heading">
            <span className="fx-ah-telegram-logo">
            <img src="/assets/iconos/telegram.png" alt="" />
            </span>
            <div>
            <strong> 
             TELEGRAM IDENTITY
            </strong>
            <small>
             PERSONAL ACCESS · USERNAME + SPCL CODE
            </small>
            </div>
            </div>
            <form className="fx-ah-telegram-form" onSubmit= {submitTelegram}>
            <label htmlFor="fx-ah-username">
             YOUR TELEGRAM USERNAME
            </label>
            <div className="fx-ah-input-row">
            <span className="fx-ah-at" aria-hidden="true">
            @
            </span>
                <div className="rbg-field">
                  <input ref={usernameRef} id="fx-ah-username" disabled={identityBusy} type="text" value={username} onChange={(event) => { setUsername(event.target.value.replace(/^@+/, "")); setIdentityOk(false); setIdentityMessage(""); }} placeholder="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={32} required />
                  {!robotAtSpecialCode && <RobotGuide inputRef={usernameRef} value={username} size={32} />}
                </div>
                {!identityOk && (
                  <button type="submit" disabled={identityBusy}>
                    {identityBusy ? "CHECKING…" : "VERIFY USER"}
                  </button>
                )}
              </div>
            </form>

            {identityMessage && (
              <p className={`fx-ah-message ${identityOk ? "fx-ah-success" : ""}`} role="status">
                {identityMessage}
              </p>
            )}

            {(identityBusy || identityOk) && (
              <form className="fx-ah-special-form" onSubmit={submitSpecial}>
                <label htmlFor="fx-ah-special">
COMPLETE SIGN-IN WITH YOUR SPCL CODE
</label>
                <div className="fx-ah-input-row">
                  <span className="fx-ah-special-prefix">
SPCL —
</span>
                  <div className="rbg-field">
                    <input ref={specialInputRef} id="fx-ah-special" onFocus={jumpToCode} onClick={jumpToCode} disabled={!identityOk} value={specialSuffix} onChange={(event) => { setSpecialSuffix( event.target.value .toUpperCase() .replace(/[^A-HJ-NP-Z2-9]/g, "") .slice(0, 4), ); setSpecialMessage(""); }} placeholder="4 CHARACTERS" maxLength={4} autoComplete="off" />
                    {robotAtSpecialCode && <RobotGuide inputRef={specialInputRef} value={specialSuffix} size={32} jumpFrom={robotJumpFrom} />}
                  </div>
                  {identityOk && (
                    <button type="submit" disabled={identityBusy || specialBusy}>
                      {specialBusy ? "CHECKING…" : "SIGN IN"}
                    </button>
                  )}
                </div>
                {specialMessage && (
                  <p className="fx-ah-message" role="alert">
                    {specialMessage}
                  </p>
                )}
              </form>
            )}

            <a
              className="fx-ah-telegram-link"
              href="https://t.me/User18Fx_bot?start=identity"
              target="_blank"
              rel="noopener noreferrer">
              Questions
              <span aria-hidden="true">
↗
</span>
            </a>
          </div>

          {/* PRIVATE BOT INBOX: codes are visible only after one-time Telegram linking. */}
          <section className="fx-ah-bot-inbox" aria-label="Telegram bot code notifications">
            <div className="fx-ah-bot-inbox-top">
              <div className="fx-ah-bot-inbox-title">
                <span
                  className={`fx-ah-bot-live ${botLinked ? "is-linked" : ""}`}
                  aria-hidden="true"
                />
                <div>
                  <strong>
BOT MESSAGES
</strong>
                  <small>
                    {botLinked ? "SECURE TELEGRAM SYNC ACTIVE" : "PRIVATE PAYMENT NOTIFICATIONS"}
                  </small>
                </div>
                {botNewMessage && botLinked && <span className="fx-ah-bot-new">
NEW
</span>}
              </div>
              {!botLinked && (
                <button type="button" className="fx-ah-bot-connect" onClick={() => setBotConnectOpen((value) => !value)} aria-expanded={botConnectOpen}>
                  {botConnectOpen ? "CLOSE" : "CONNECT"}
                </button>
              )}
            </div>

            {botLinked ? (
              botItems.length > 0 ? (
                <div className="fx-ah-bot-list" aria-live="polite" aria-atomic="false">
                  {botItems.map((item) => (
                    <div key={item.code} className="fx-ah-bot-message">
                      <div className="fx-ah-bot-message-meta">
                        <span>USER FX BOT · {item.planId.toUpperCase()}</span>
                        <span>
                          {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ""}
                        </span>
                      </div>
                      <p>
PAYMENT CONFIRMED · YOUR PRIVATE ACCESS CODE IS READY.
</p>
                      <div className="fx-ah-bot-code-row">
                        <code>
{item.code}
</code>
                        <button type="button" onClick={() => void copyBotCode(item.code)}>
                          COPY
                        </button>
                        <button type="button" className="fx-ah-bot-use" onClick={() => useBotCode(item)}>
                          USE
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="fx-ah-bot-empty" role="status">
                  CONNECTED · WAITING FOR A CODE FROM YOUR TELEGRAM BOT.
                </p>
              )
            ) : (
              <p className="fx-ah-bot-empty">
                LINK YOUR TELEGRAM ACCOUNT ONCE TO RECEIVE YOUR PAID CODE HERE, TOO.
              </p>
            )}

            {!botLinked && botConnectOpen && (
              <form className="fx-ah-bot-link-form" onSubmit={connectBotInbox}>
                <p>
1. OPEN THE BOT AND REQUEST YOUR ONE-TIME WEB CHAT LINK.
</p>
                <a
                  href="https://t.me/User18Fx_bot?start=webchat"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fx-ah-bot-telegram-link">
                  OPEN TELEGRAM ↗
                </a>
                <label htmlFor="fx-ah-bot-link-code">
                  2. PASTE THE FXCHAT CODE SENT BY THE BOT
                </label>
                <div className="fx-ah-bot-link-row">
                  <input id="fx-ah-bot-link-code" type="text" value={botLinkCode} onChange={(event) => setBotLinkCode( event.target.value.toUpperCase().replace(/\s/g, "").slice(0, 27), ) } placeholder="FXCHAT-XXXXXXXXXXXXXXXXXXXX" autoComplete="off" spellCheck={false} />
                  <button type="submit" disabled={!botConsent || botLinkBusy}>
                    {botLinkBusy ? "LINKING…" : "LINK"}
                  </button>
                </div>
                <label className="fx-ah-bot-consent">
                  <input type="checkbox" checked={botConsent} onChange={(event) => setBotConsent(event.target.checked)} />
                  <span>
                    I AGREE TO SYNC PRIVATE BOT MESSAGES IN THIS BROWSER AND ACCEPT THE{" "}
                    <a href="/chat-terms" target="_blank" rel="noopener noreferrer">
                      CHAT TERMS
                    </a>
                    .
                  </span>
                </label>
              </form>
            )}
            {botError && (
              <p className="fx-ah-bot-error" role="alert">
                {botError}
              </p>
            )}
          </section>

          {/* PAID ACCESS CODE */}
          <div className="fx-ah-paid-zone">
            <div className="fx-ah-zone-heading">
              <span className="fx-ah-paid-symbol" aria-hidden="true">
                <svg width="38" height="38" viewBox="0 0 40 40" fill="currentColor" focusable="false">
                  <path fillRule="evenodd" d="M20 1a19 19 0 1 0 0 38 19 19 0 1 0 0-38ZM20 5l4.1 10.2 11 .7-8.5 7 2.7 10.6L20 27.6l-9.3 5.9 2.7-10.6-8.5-7 11-.7Z" />
                </svg>
              </span>
              <div>
                <strong>
{prefix === "SPCL" ? "SPECIAL ACCESS" : "PAID ACCESS CODE"}
</strong>
                <small>
{prefix === "SPCL" ? "TELEGRAM IDENTITY · SPCL" : "YOUR CODE FROM A TELEGRAM STARS PAYMENT"}
</small>
              </div>
            </div>

            <form className="fx-ah-paid-form" onSubmit={submitPaidCode}>
              {prefix === "SPCL" && (
                <label style={{display:"grid", gap:6}}>
                  TELEGRAM USERNAME
                  <input type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
                    placeholder="@username" value={fxInlineUser ?? username} disabled={codeBusy}
                    onChange={event => { setFxInlineUser(event.target.value.replace(/^@+/, "")); setCodeError(""); }}
                    style={{width:"100%",minWidth:0,height:44,padding:"0 12px",fontSize:16,color:"white",background:"#040a12",border:"1px solid #428996",borderRadius:6}} required />
                </label>
              )}
              <label htmlFor="fx-ah-paid-code">
ENTER YOUR 4-CHARACTER CODE
</label>

              <div className="fx-ah-input-row fx-ah-paid-inputs">
                {/* FX_PREFIX_ART_START */}
                <details className="fx-code-up"
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
                  }}
                  onKeyDown={(event) => {
                    const box = event.currentTarget;
                    if (event.key === "Escape" && box.open) {
                      event.preventDefault();
                      event.stopPropagation();
                      box.open = false;
                      box.querySelector("summary")?.focus();
                    }
                    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                      event.preventDefault();
                      box.open = true;
                      const list = Array.from(box.querySelectorAll<HTMLButtonElement>("button:enabled"));
                      const index = list.findIndex(item => item === document.activeElement);
                      const up = event.key === "ArrowUp";
                      list[index < 0 ? (up ? list.length - 1 : 0) : (index + (up ? -1 : 1) + list.length) % list.length]?.focus();
                    }
                  }}>
                  <summary aria-label={`Access code: ${prefix}`} data-plan={prefix}>
                    {prefix}
                    {(prefix === "SPCL" || prefix === "VIPX") && <svg viewBox="0 0 36 24" width="15" height="10" fill={prefix === "VIPX" ? "#00FFD0" : "currentColor"} aria-hidden="true"><path d="m18 0 8 12 10-8-4 20H4L0 4l10 8 8-12z" /></svg>}
                  </summary>
                  <div className="fx-code-options">
                    {(["BSIC", "PRX0", "VIPX", "SPCL"] as const).filter(plan => plan !== prefix).map(plan => (
                      <button key={plan} type="button" data-plan={plan}
                        disabled={codeBusy || attempts >= MAX_ATTEMPTS}
                        aria-label={plan === "SPCL" ? "SPCL — Telegram Identity" : plan}
                        onMouseDown={event => event.preventDefault()}
                        onClick={(event) => {
                          const box = event.currentTarget.closest("details");
                          if (box) box.open = false;
                          if (plan !== prefix) {
                            setPrefix(plan);
                            setSuffix("");
                            setCodeError("");
                          }
                          document.getElementById("fx-ah-paid-code")?.focus();
                        }}>
                        {plan}
                        {(plan === "SPCL" || plan === "VIPX") && (
                          <svg viewBox="0 0 36 24" xmlns="http://www.w3.org/2000/svg" width="18" height="12" fill={plan === "VIPX" ? "#00FFD0" : "currentColor"} aria-hidden="true">
                            <path d="m18 0 8 12 10-8-4 20H4L0 4l10 8 8-12z" />
                          </svg>
                        )}
                      </button>
                    ))}
                  </div>
                  <style>{`
                    .fx-code-up { position:relative; flex:0 0 clamp(96px,23vw,130px); }
                    .fx-code-up[open] { z-index:20; }
                    .fx-code-up [data-plan="BSIC"] { --art:url('/assets/iconBasic.png'); }
                    .fx-code-up [data-plan="PRX0"] { --art:url('/assets/iconPro.png'); }
                    .fx-code-up [data-plan="VIPX"] { --art:url('/assets/iconVip.png'); }
                    .fx-code-up [data-plan="SPCL"] { --art:linear-gradient(120deg,#0b82cb,#05416c); }
                    .fx-code-up summary, .fx-ah-paid-form .fx-code-up button {
                      display:flex; align-items:center; justify-content:space-between;
                      width:100%; min-height:44px; padding:0 12px; box-sizing:border-box;
                      background:linear-gradient(#0004,#0008),var(--art) center 48%/cover;
                      color:white; line-height:1.2; font-size:17px; font-weight:800;
                      text-shadow:0 1px 4px #000; cursor:pointer;
                      border:1px solid #43808e; border-radius:6px;
                    }
                    .fx-code-up summary {height:48px; list-style:none}
                    .fx-code-up summary::-webkit-details-marker {display:none}
                    .fx-code-up summary::after {content:"";width:7px;height:7px;border:solid white;border-width:2px 2px 0 0;transform:rotate(-45deg)}
                    .fx-code-up[open] summary::after {transform:rotate(135deg)}
                    .fx-code-up .fx-code-options {
                      position:absolute; bottom:calc(100% + 6px); left:0; right:0;
                      display:grid; gap:4px; padding:4px; border-radius:9px;
                      background:#06131d; box-shadow:0 4px 22px #000b;
                      max-height:45dvh; overflow:auto;
                    }
                    .fx-code-up:not([open]) .fx-code-options {display:none}
                    .fx-code-up button:hover, .fx-code-up :focus-visible {outline:2px solid #4ce6fa;outline-offset:-2px}
                  `}</style>
                </details>
                {/* FX_PREFIX_ART_END */}

                <span className="fx-ah-code-separator" aria-hidden="true">
                  —
                </span>

                <input ref={paidInputRef} id="fx-ah-paid-code" value={suffix} onChange={(event) => { setSuffix( event.target.value .toUpperCase() .replace(/[^A-HJ-NP-Z2-9]/g, "") .slice(0, 4), ); setCodeError(""); }} onPaste={pastePaidCode} placeholder="CODE" maxLength={4} autoComplete="off" required disabled={codeBusy || attempts >= MAX_ATTEMPTS} />

                <button className="fx-ah-paid-submit" type="submit" disabled={codeBusy || attempts >= MAX_ATTEMPTS}>
                  {codeBusy ? "CHECKING…" : "ENTER"}
                </button>
              </div>

              <small className="fx-ah-attempts">
                {attempts >= MAX_ATTEMPTS
                  ? "PLEASE REFRESH OR CONTACT SUPPORT"
                  : `${MAX_ATTEMPTS - attempts} ATTEMPTS AVAILABLE`}
              </small>

              {codeError && (
                <p className="fx-ah-message" role="alert">
                  {codeError}
                </p>
              )}
            </form>
          </div>

          <footer className="fx-ah-footer">
            <span>
SECURE CHECKS · NO ACCESS WITHOUT SERVER VERIFICATION
</span>
            <a href="/privacy">
PRIVACY
</a>
          </footer>
        </section>
        <div className="fx-ah-promotions">
          <div className="fx-ah-promotions-head">
            <div>
              <small>USER FX COLLECTION</small>
              <h2>Explore memberships</h2>
            </div>
            <div className="fx-ah-promo-arrows">
              <button type="button" aria-label="Previous membership" onClick={() => movePromotions(-1)}>&#8592;</button>
              <button type="button" aria-label="Next membership" onClick={() => movePromotions(1)}>&#8594;</button>
            </div>
          </div>
          <section ref={promotionsRef} className="fx-ah-memberships" aria-label="Choose an access membership">
          {PLANS.map((plan) => (
            <article key={plan.id} className={`fx-ah-tier fx-ah-${plan.id}`}>
              <span className="fx-ah-tier-numeral" aria-hidden="true">
                {plan.numeral}
              </span>
              {plan.id === "pro" && (
                <video className="fx-ah-tier-video" src="/assets/FX-Y24V01.mp4" autoPlay loop muted playsInline preload="metadata" aria-hidden="true" />
              )}
                <div className="fx-ah-tier-image" aria-hidden="true" />
                <div className="fx-ah-tier-content">
                <div className="fx-ah-tier-top">
                <div className="fx-ah-tier-title-block">
                <h2 className="fx-ah-tier-title">     
             
<span
  className={`fx-ah-letter-art ${
    plan.id === "basic"
      ? "fx-ah-letter-art--rose"
      : plan.id === "pro"
        ? "fx-ah-letter-art--crown"
        : "fx-ah-letter-art--vip"
  }`}
  style={{
    display: "inline-block",
    backgroundImage:
      plan.id === "basic"
        ? 'url("/assets/iconBasic.png")'
        : plan.id === "pro"
          ? 'url("/assets/iconPro.png")'
          : 'url("/assets/iconVip.png")',
    backgroundSize: "cover",
    backgroundPosition: "center 48%",
    backgroundRepeat: "no-repeat",
    backgroundClip: "text",
    WebkitBackgroundClip: "text",
    color: "transparent",
    WebkitTextFillColor: "transparent",
    textShadow: "none",
  }}
>
  {plan.name}
</span>

                </h2>
                <button
                      type="button"
                      className="fx-ah-prefix-select"
                      onClick={() => pickPlan(plan.prefix)}
                      aria-label={`Select ${plan.prefix} for an existing paid code`}
                      title="Select this code prefix">
                      {plan.prefix}
                    </button>
                  </div>
                  <div className="fx-ah-tier-price">
                    <strong>✪{plan.stars}</strong>
                    <span>
TELEGRAM STARS
</span>
                  </div>
                </div>
                <p className="fx-ah-tier-description">
{plan.description}
</p>
                <div className="fx-ah-tier-bottom">
                  <span className="fx-ah-tier-meta">
                    {plan.days} DAYS · <VideoCallIcon className="fx-ah-call-icon" /> {plan.session.toUpperCase()}
                  </span>
                  <a
                    className="fx-ah-tier-cta"
                    href={`https://t.me/User18Fx_bot?start=pay_${plan.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Get ${plan.name} membership through Telegram Stars`}
                     title="Open Telegram payment">
            {plan.cta}
           <span aria-hidden="true">
            ↗
           </span>
           </a>
           </div>
           </div>
           </article>
            ))}
           </section>
        </div>
    
      </div>
    </main>
  );
}
