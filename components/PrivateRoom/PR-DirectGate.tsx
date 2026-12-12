import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { motion, useReducedMotion } from "framer-motion";
import { EASE, stagger } from "@/lib/motion";

import "./PR-DirectGate.css";

const gateBlock = {
  hidden: { opacity: 0, y: 24, filter: "blur(4px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.55, ease: EASE } },
};

const ACCESS_CODE_KEY = "userfx_access_code";

const STORAGE_KEY = "vault_unlocked";

const USERNAME_STORAGE_KEY = "userfx_telegram_username";

const MAX_ATTEMPTS = 5;

const SESSION_CHECK_TIMEOUT_MS = 6000;

type DirectGateProps = {
  children: ReactNode;
  forceOpen?: boolean;
  onRequestClose?: () => void;
  inlineCode?: boolean;
  inlineActive?: boolean;
  embeddedChooser?: boolean;
};

type SessionResponse = {
  ok?: boolean;

  authenticated?: boolean;

  planId?: "basic" | "pro" | "vip";

  telegramUsername?: string;

  error?: string;
};

type VerifyResponse = {
  ok?: boolean;

  planId?: "basic" | "pro" | "vip";

  error?: string;
};

type TelegramEligibilityResponse = {
  ok?: boolean;

  eligible?: boolean;

  username?: string;

  error?: string;
};

type IdentityResponse = {
  ok?: boolean;

  verified?: boolean;

  username?: string;

  error?: string;
};

type AccessPlanId = "basic" | "pro" | "vip";

type SecondaryMode = "none" | "code" | "plans";

const ACCESS_PLANS: Array<{
  id: AccessPlanId;

  name: string;

  prefix: "BSIC" | "PRX0" | "VIPX";

  stars: number;

  emoji: string;
}> = [
  {
    id: "basic",

    name: "BASIC",

    prefix: "BSIC",

    stars: 350,

    emoji: "🌹",
  },

  {
    id: "pro",

    name: "PRO",

    prefix: "PRX0",

    stars: 750,

    emoji: "🔥",
  },

  {
    id: "vip",

    name: "VIP",

    prefix: "VIPX",

    stars: 1500,

    emoji: "👑",
  },
];

function normalizeTelegramUsername(value: string) {
  const clean = String(value || "")
    .trim()

    .replace(/^@+/, "")

    .replace(/[^A-Za-z0-9\_]/g, "")

    .slice(0, 32);

  return clean ? `@${clean}` : "";
}

function normalizeSpecialSuffix(value: string) {
  return String(value || "")
    .trim()

    .toUpperCase()

    .replace(/^SPCL-?/i, "")

    .replace(/[^A-HJ-NP-Z2-9]/g, "")

    .slice(0, 4);
}

export default function PrivateRoomDirectGate({
  children,
  forceOpen = false,
  onRequestClose,
  inlineCode = false,
  inlineActive = true, embeddedChooser = false,
}: DirectGateProps) {
  const accessHash = typeof window !== "undefined" ? window.location.hash : "";
  const forceGate = inlineCode || forceOpen || embeddedChooser || accessHash.startsWith("#/private-room-access");

  const [checking, setChecking] = useState(!forceGate);

  const [authenticated, setAuthenticated] = useState(false);

  const [prefix, setPrefix] = useState("BSIC");

  const [suffix, setSuffix] = useState("");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [attempts, setAttempts] = useState(0);

  const prefixDropdownRef = useRef<HTMLDivElement>(null);

  const [prefixMenuOpen, setPrefixMenuOpen] = useState(false);

  const [secondaryMode, setSecondaryMode] = useState<SecondaryMode>(
    inlineCode
      ? "code"
      : forceGate
        ? accessHash.startsWith("#/private-room-access/plans")
          ? "plans"
          : "none"
        : "none",
  );
  useEffect(() => {
    if (embeddedChooser) return;
    const supplied = new URLSearchParams(window.location.search).get("code");
    const match = String(supplied || "")
      .trim()
      .toUpperCase()
      .match(/^(SPCL|BSIC|PRX0|VIPX)-([A-HJ-NP-Z2-9]{4})$/);
    if (!match) return;
    setPrefix(match[1]);
    setSuffix(match[2]);
    setSecondaryMode("code");
    // Prefilling never grants access: the existing verifier still checks it.
    const url = new URL(window.location.href);
    url.searchParams.delete("code");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const [telegramUsername, setTelegramUsername] = useState("");

  const [telegramVerified, setTelegramVerified] = useState(false);

  const [telegramLoading, setTelegramLoading] = useState(false);

  const [telegramError, setTelegramError] = useState("");

  const [verifiedStage, setVerifiedStage] = useState<"idle" | "granted" | "actions">("idle");

  const [selectedPlan, setSelectedPlan] = useState<AccessPlanId | null>(null);

  const [specialCode, setSpecialCode] = useState("");

  const [specialLoading, setSpecialLoading] = useState(false);

  const [usernameRemembered, setUsernameRemembered] = useState(false);

  const [notice, setNotice] = useState("");

  const returningIdentityRef = useRef(false);

  const sessionRestoreAttemptedRef = useRef(false);

  function openTelegramLink(url: string) {
    const telegram = window.Telegram?.WebApp as
      { openTelegramLink?: (telegramUrl: string) => void } | undefined;

    if (typeof telegram?.openTelegramLink === "function") {
      telegram.openTelegramLink(url);

      return;
    }

    window.open(url, "\_blank", "noopener,noreferrer");
  }

  function getTelegramWebAppUsername() {
    const telegram = window.Telegram?.WebApp as
      { initDataUnsafe?: { user?: { username?: string } } } | undefined;

    return normalizeTelegramUsername(telegram?.initDataUnsafe?.user?.username || "");
  }

  function rememberTelegramUsername(value = telegramUsername) {
    const normalizedUsername = normalizeTelegramUsername(value);

    if (!normalizedUsername) {
      setTelegramError("ENTER A TELEGRAM USERNAME TO REMEMBER");
      setNotice("");
      return "";
    }

    try {
      localStorage.setItem(USERNAME_STORAGE_KEY, normalizedUsername);
    } catch {
      // Storage unavailable.
    }

    setTelegramUsername(normalizedUsername);
    setUsernameRemembered(true);
    setTelegramError("");
    setNotice(`USERNAME REMEMBERED · ${normalizedUsername}`);

    return normalizedUsername;
  }

  function toggleSecondaryMode(nextMode: Exclude<SecondaryMode, "none">) {
    setSecondaryMode((current) => (current === nextMode ? "none" : nextMode));

    setError("");
  }

  async function handleFastPaste() {
    try {
      const clipboard = await navigator.clipboard.readText();

      const clean = String(clipboard || "")
        .trim()

        .toUpperCase()

        .replace(/\s+/g, "");

      const fullCode = clean.match(/^(BSIC|PRX0|VIPX|SPCL)-?([A-HJ-NP-Z2-9]{4})$/);

      if (fullCode) {
        setPrefix(fullCode[1]);

        setSuffix(fullCode[2]);
      } else {
        const lastFour = clean

          .replace(/[^A-HJ-NP-Z2-9]/g, "")

          .slice(-4);

        setSuffix(lastFour);
      }

      setError("");
    } catch {
      setError("ALLOW CLIPBOARD ACCESS TO PASTE");
    }
  }

  /* ─────   SAVED TELEGRAM USERNAME ─────── */

  useEffect(() => {
    if (inlineCode && !inlineActive) return;
    try {
      const saved = normalizeTelegramUsername(localStorage.getItem(USERNAME_STORAGE_KEY) || "");

      if (saved) {
        setTelegramUsername(saved);
        setUsernameRemembered(true);
      }
    } catch {}
  }, [inlineCode, inlineActive]);

  /* ═══════════ VERIFIED TRANSITION ═══════════ */

  useEffect(() => {
    if (!telegramVerified) {
      setVerifiedStage("idle");

      return;
    }

    setSecondaryMode("none");

    setVerifiedStage("granted");
  }, [telegramVerified]);

  /* ─────   RETURN FROM TELEGRAM · SPECIAL CODE ─────── */

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (embeddedChooser || params.get("identity") !== "1") return;

    let savedUsername = "";

    try {
      savedUsername = normalizeTelegramUsername(
        params.get("username") ||
          localStorage.getItem(USERNAME_STORAGE_KEY) ||
          getTelegramWebAppUsername() ||
          "",
      );
    } catch {
      savedUsername = normalizeTelegramUsername(
        params.get("username") || getTelegramWebAppUsername() || "",
      );
    }

    if (!savedUsername) return;

    let cancelled = false;

    const controller = new AbortController();

    const timeoutId = setTimeout(() => controller.abort(), SESSION_CHECK_TIMEOUT_MS);

    returningIdentityRef.current = true;

    async function restoreTelegramIdentity() {
      try {
        setTelegramLoading(true);

        setTelegramError("");

        const response = await fetch(
          `/api/telegram-eligibility?username=${encodeURIComponent(savedUsername)}`,

          {
            method: "GET",

            headers: { Accept: "application/json" },

            credentials: "same-origin",

            cache: "no-store",

            signal: controller.signal,
          },
        );

        const data: TelegramEligibilityResponse = await response.json().catch(() => ({}));

        if (!response.ok || !data?.eligible) {
          throw new Error(data?.error || "USERNAME IS NOT ACTIVE IN TELEGRAMFX");
        }

        if (cancelled) return;

        const verifiedUsername = normalizeTelegramUsername(data.username || savedUsername);

        setTelegramUsername(verifiedUsername);

        setTelegramVerified(true);

        setUsernameRemembered(true);

        setPrefix("SPCL");

        setSuffix("");

        setSpecialCode("");

        setSecondaryMode("none");

        try {
          localStorage.setItem(USERNAME_STORAGE_KEY, verifiedUsername);
        } catch {
          /* storage unavailable */
        }
      } catch (returnError) {
        if (!cancelled) {
          returningIdentityRef.current = false;

          setTelegramVerified(false);

          setTelegramError(
            returnError instanceof Error && returnError.name === "AbortError"
              ? "CONNECTION TIMED OUT · TRY AGAIN"
              : returnError instanceof Error && returnError.message
                ? returnError.message
                : "TELEGRAM IDENTITY CHECK FAILED",
          );
        }
      } finally {
        clearTimeout(timeoutId);

        if (!cancelled) {
          setTelegramLoading(false);

          const cleanParams = new URLSearchParams(window.location.search);

          cleanParams.delete("identity");

          cleanParams.delete("username");

          const query = cleanParams.toString();

          window.history.replaceState(
            {},

            "",

            `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
          );
        }
      }
    }

    void restoreTelegramIdentity();

    return () => {
      cancelled = true;

      controller.abort();

      clearTimeout(timeoutId);
    };
  }, []);

  /* ─────   EXISTING ACCESS SESSION ─────── */

  useEffect(() => {
    if (forceGate) {
      setAuthenticated(false);

      setChecking(false);

      return;
    }

    let cancelled = false;

    const controller = new AbortController();

    const timeoutId = setTimeout(() => controller.abort(), SESSION_CHECK_TIMEOUT_MS);

    fetch("/api/access-session", {
      method: "GET",

      headers: { Accept: "application/json" },

      credentials: "same-origin",

      cache: "no-store",

      signal: controller.signal,
    })
      .then((response) => response.json().then((data: SessionResponse) => ({ response, data })))

      .then(({ response, data }) => {
        if (cancelled) return;

        if (response.ok && data?.authenticated) {
          try {
            sessionStorage.setItem(STORAGE_KEY, "true");

            if (data.planId) sessionStorage.setItem("vault_plan", data.planId);
          } catch {}

          setAuthenticated(true);
        } else {
          try {
            sessionStorage.removeItem(STORAGE_KEY);
          } catch {}

          setAuthenticated(false);
        }
      })

      .catch(() => {
        // Cubre tanto fallos de red como el abort por timeout:

        // nunca dejamos "checking" colgado indefinidamente.

        if (!cancelled) setAuthenticated(false);
      })

      .finally(() => {
        clearTimeout(timeoutId);

        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;

      controller.abort();

      clearTimeout(timeoutId);
    };
  }, [forceGate]);

  useEffect(() => {
    if (forceGate || checking || authenticated) return;
    if (sessionRestoreAttemptedRef.current) return;

    sessionRestoreAttemptedRef.current = true;

    let cancelled = false;

    async function restoreIdentityAccessSession() {
      try {
        const identityResponse = await fetch("/api/identity", {
          method: "GET",
          headers: { Accept: "application/json" },
          credentials: "same-origin",
          cache: "no-store",
        });

        const identityData: IdentityResponse = await identityResponse.json().catch(() => ({}));

        if (!identityResponse.ok || !identityData?.verified || !identityData?.username) {
          return;
        }

        const sessionResponse = await fetch("/api/access-session", {
          method: "POST",
          headers: { Accept: "application/json" },
          credentials: "same-origin",
          cache: "no-store",
        });

        const sessionData: SessionResponse = await sessionResponse.json().catch(() => ({}));

        if (!sessionResponse.ok || !sessionData?.authenticated || cancelled) {
          return;
        }

        const restoredUsername = normalizeTelegramUsername(
          sessionData.telegramUsername || identityData.username || "",
        );

        if (restoredUsername) {
          rememberTelegramUsername(restoredUsername);
        }

        try {
          sessionStorage.setItem(STORAGE_KEY, "true");
          sessionStorage.setItem("vault_plan", sessionData.planId || "vip");
        } catch {
          // Storage unavailable.
        }

        if (!cancelled) {
          setAuthenticated(true);
        }
      } catch {
        // No identity session available in this browser context.
      }
    }

    void restoreIdentityAccessSession();

    return () => {
      cancelled = true;
    };
  }, [authenticated, checking, forceGate]);

  useEffect(() => {
    function closePrefixMenu(event: MouseEvent) {
      if (prefixDropdownRef.current && !prefixDropdownRef.current.contains(event.target as Node)) {
        setPrefixMenuOpen(false);
      }
    }

    function closePrefixMenuOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPrefixMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", closePrefixMenu);

    document.addEventListener("keydown", closePrefixMenuOnEscape);

    return () => {
      document.removeEventListener("mousedown", closePrefixMenu);

      document.removeEventListener("keydown", closePrefixMenuOnEscape);
    };
  }, []);

  /* ─────   LOCK PRIVATE GATE VIEWPORT ─────── */

  useEffect(() => {
    if (embeddedChooser || inlineCode || checking || authenticated) return;

    if (typeof window === "undefined") return;

    const isMobile = window.innerWidth <= 650;

    if (isMobile) return; // en móvil no bloqueamos overflow

    const bodyOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = bodyOverflow;
    };
  }, [checking, authenticated, inlineCode, embeddedChooser]);

  /* ─────   VERIFY CODE ─────── */

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading || attempts >= MAX_ATTEMPTS) return;

    const normalizedPrefix = prefix
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    const normalizedSuffix = suffix
      .trim()
      .toUpperCase()
      .replace(/[^A-HJ-NP-Z2-9]/g, "");

    if (!/^(BSIC|PRX0|VIPX|SPCL)$/.test(normalizedPrefix) || normalizedSuffix.length !== 4) {
      setError("ENTER YOUR COMPLETE ACCESS CODE");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setNotice("");

      if (normalizedPrefix === "SPCL") {
        const rememberedUsername = normalizeTelegramUsername(telegramUsername);
        if (!rememberedUsername) {
          setError("ENTER YOUR TELEGRAM USERNAME");
          return;
        }

        const identityResponse = await fetch("/api/identity", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          cache: "no-store",
          body: JSON.stringify({
            username: rememberedUsername,
            code: `SPCL-${normalizedSuffix}`,
          }),
        });

        const identityData: IdentityResponse = await identityResponse.json().catch(() => ({}));

        if (!identityResponse.ok || !identityData?.verified) {
          setAttempts((current) => current + 1);
          setSuffix("");
          throw new Error(identityData?.error || "IDENTITY VERIFICATION FAILED");
        }

        const sessionResponse = await fetch("/api/access-session", {
          method: "POST",
          headers: { Accept: "application/json" },
          credentials: "same-origin",
          cache: "no-store",
        });

        const sessionData: SessionResponse = await sessionResponse.json().catch(() => ({}));

        if (!sessionResponse.ok || !sessionData?.authenticated) {
          throw new Error(sessionData?.error || "PRIVATE SESSION COULD NOT BE CREATED");
        }

        const fullCode = `SPCL-${normalizedSuffix}`;

        try {
          sessionStorage.setItem(STORAGE_KEY, "true");
          sessionStorage.setItem(ACCESS_CODE_KEY, fullCode);
          sessionStorage.setItem("vault_plan", "vip");
          localStorage.setItem("vault_saved_code", fullCode);
        } catch {
          // Storage unavailable.
        }

        rememberTelegramUsername(rememberedUsername);
        setNotice(`USERNAME REMEMBERED · ${rememberedUsername} · ACCESS GRANTED`);

        window.setTimeout(() => {
          setAuthenticated(true);
        }, 650);

        return;
      }

      const response = await fetch("/api/verify", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          prefix: normalizedPrefix,
          suffix: normalizedSuffix,
        }),
      });

      const data: VerifyResponse = await response.json().catch(() => ({}));

      if (!response.ok || !data?.ok) {
        setAttempts((current) => current + 1);
        setSuffix("");
        setError(data?.error || "ACCESS CODE NOT VALID");
        return;
      }

      const sessionResponse = await fetch("/api/access-session", {
        method: "GET",
        headers: { Accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store",
      });
      const sessionData: SessionResponse = await sessionResponse.json().catch(() => ({}));

      if (!sessionResponse.ok || !sessionData?.authenticated) {
        throw new Error(sessionData?.error || "PRIVATE SESSION COULD NOT BE CONFIRMED");
      }

      const fullCode = `${normalizedPrefix}-${normalizedSuffix}`;

      try {
        sessionStorage.setItem(STORAGE_KEY, "true");
        sessionStorage.setItem(ACCESS_CODE_KEY, fullCode);

        if (data.planId) {
          sessionStorage.setItem("vault_plan", data.planId);
        }

        localStorage.setItem("vault_saved_code", fullCode);
      } catch {
        // Storage unavailable.
      }

      const rememberedUsername = normalizeTelegramUsername(telegramUsername);

      if (rememberedUsername) {
        rememberTelegramUsername(rememberedUsername);
        setNotice(`USERNAME REMEMBERED · ${rememberedUsername} · ACCESS GRANTED`);
      } else {
        setNotice("ACCESS GRANTED · SESSION ACTIVE");
      }

      window.setTimeout(() => {
        setAuthenticated(true);
      }, 650);
    } catch (submitError) {
      setError(
        submitError instanceof Error && submitError.message
          ? submitError.message
          : "CONNECTION ERROR · TRY AGAIN",
      );
    } finally {
      setLoading(false);
    }
  }

  /* ─────   TELEGRAM USERNAME CHECK ─────── */

  async function handleTelegramSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (telegramLoading || specialLoading) return;

    const normalizedUsername = normalizeTelegramUsername(telegramUsername);

    /* reset Telegram-return mode for manual checks */

    returningIdentityRef.current = false;

    if (!normalizedUsername) {
      setTelegramError("ENTER A VALID TELEGRAM USERNAME");

      setTelegramVerified(false);

      return;
    }

    try {
      setTelegramLoading(true);

      setTelegramError("");

      setTelegramVerified(false);

      setSpecialCode("");

      const response = await fetch(
        `/api/telegram-eligibility?username=${encodeURIComponent(normalizedUsername)}`,

        {
          method: "GET",

          headers: { Accept: "application/json" },

          credentials: "same-origin",

          cache: "no-store",
        },
      );

      const data: TelegramEligibilityResponse = await response.json().catch(() => ({}));

      if (!response.ok || !data?.eligible) {
        throw new Error(data?.error || "USERNAME IS NOT ACTIVE IN TELEGRAMFX");
      }

      const verifiedUsername = normalizeTelegramUsername(data.username || normalizedUsername);

      setTelegramUsername(verifiedUsername);

      setTelegramVerified(true);

      setUsernameRemembered(true);

      rememberTelegramUsername(verifiedUsername);
    } catch (telegramCheckError) {
      setTelegramError(
        telegramCheckError instanceof Error && telegramCheckError.message
          ? telegramCheckError.message
          : "TELEGRAMFX CHECK FAILED",
      );
    } finally {
      setTelegramLoading(false);
    }
  }

  /* ─────   SPECIAL CODE · FAST PASTE ─────── */

  async function handleSpecialPaste() {
    try {
      const clipboard = await navigator.clipboard.readText();

      const pastedCode = normalizeSpecialSuffix(clipboard);

      setSpecialCode(pastedCode);

      setTelegramError("");
    } catch {
      setTelegramError("ALLOW CLIPBOARD ACCESS TO PASTE");
    }
  }

  /* ─────   SPECIAL CODE VERIFY ─────── */

  async function handleSpecialSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!telegramVerified || specialLoading || telegramLoading) return;

    const normalizedUsername = normalizeTelegramUsername(telegramUsername);

    const specialSuffix = normalizeSpecialSuffix(specialCode);

    if (!normalizedUsername || specialSuffix.length !== 4) {
      setTelegramError("ENTER YOUR COMPLETE SPCL CODE");

      return;
    }

    try {
      setSpecialLoading(true);

      setTelegramError("");

      const identityResponse = await fetch("/api/identity", {
        method: "POST",

        headers: {
          Accept: "application/json",

          "Content-Type": "application/json",
        },

        credentials: "same-origin",

        cache: "no-store",

        body: JSON.stringify({
          username: normalizedUsername,

          code: `SPCL-${specialSuffix}`,
        }),
      });

      const identityData: IdentityResponse = await identityResponse.json().catch(() => ({}));

      if (!identityResponse.ok || !identityData?.verified) {
        throw new Error(identityData?.error || "IDENTITY VERIFICATION FAILED");
      }

      const sessionResponse = await fetch("/api/access-session", {
        method: "POST",

        headers: { Accept: "application/json" },

        credentials: "same-origin",

        cache: "no-store",
      });

      const sessionData: SessionResponse = await sessionResponse.json().catch(() => ({}));

      if (!sessionResponse.ok || !sessionData?.authenticated) {
        throw new Error(sessionData?.error || "PRIVATE SESSION COULD NOT BE CREATED");
      }

      try {
        sessionStorage.setItem(STORAGE_KEY, "true");

        sessionStorage.setItem("vault_plan", "vip");

        sessionStorage.setItem(ACCESS_CODE_KEY, `SPCL-${specialSuffix}`);
      } catch {
        // Mobile WebViews can block client storage.
      }

      rememberTelegramUsername(normalizedUsername);
      setNotice(`USERNAME REMEMBERED · ${normalizedUsername} · SESSION ACTIVE`);

      window.setTimeout(() => {
        setAuthenticated(true);
      }, 650);
    } catch (specialError) {
      setSpecialCode("");

      setTelegramError(
        specialError instanceof Error && specialError.message
          ? specialError.message
          : "SPECIAL CODE VERIFICATION FAILED",
      );
    } finally {
      setSpecialLoading(false);
    }
  }

  // Paid codes open directly; SPCL still exposes the identity verification step.
  const paidCodeFirst = forceGate && prefix !== "SPCL" && !telegramVerified;

  const reducedMotion = useReducedMotion();

  // FX_EMBEDDED_ACCESS_REDIRECT_V11
  useEffect(() => {
    if (embeddedChooser && authenticated) {
      if (window.location.pathname !== "/") window.location.assign("/#/private-room");
      else window.location.hash = "#/private-room";
    }
  }, [embeddedChooser, authenticated]);

  if (checking) {
    return (
      <main className="pvr-direct-checking">
        <span>USER FX</span>

        <strong>CHECKING PRIVATE ACCESS…</strong>
      </main>
    );
  }

  if (authenticated) {
    return <>{children}</>;
  }

  // Both the full-page gate and the landing card use this exact same form and verifier.
  const codeEntry = (
    <form className="pvr-direct-form pvr-direct-secondary-panel" onSubmit={handleSubmit}>
      {prefix === "SPCL" && (
        <label className="fx-spcl-user" style={{display:"grid",gap:6,width:"100%",marginBottom:10}}>
          TELEGRAM USERNAME
          <input type="text" placeholder="@username" autoComplete="username" autoCapitalize="none"
            value={telegramUsername} disabled={loading} required spellCheck={false}
            onChange={event => { setTelegramUsername(event.target.value); setError(""); }}
            style={{width:"100%",minWidth:0,height:44,fontSize:16,padding:"0 12px",color:"white",background:"#040a12",border:"1px solid #428996",borderRadius:6}} />
        </label>
      )}
      <div className="pvr-direct-code-line">
        <div
          className={`pvr-direct-inputs ${prefix === "SPCL" || suffix.length > 0 ? "is-on" : "is-off"}`}
          data-prefix={prefix}>
          <div
            ref={prefixDropdownRef}
            className={`pvr-direct-prefixes ${prefixMenuOpen ? "is-open" : ""}`}>
            <button
              type="button"
              className="pvr-direct-prefix pvr-plan-prefix-art"
              data-plan-prefix={prefix}
              onClick={() =>
                !loading && attempts < MAX_ATTEMPTS && setPrefixMenuOpen((current) => !current)
              }
              disabled={loading || attempts >= MAX_ATTEMPTS}
              aria-haspopup="listbox"
              aria-expanded={prefixMenuOpen}
              aria-label="Access code prefix">
              {prefix === "PRX0" && inlineActive && !reducedMotion && (
                <video
                  className="pvr-plan-prefix-video"
                  src="/assets/FX-Y24V01.mp4"
                  poster="/icon7.png"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-hidden="true"
                />
              )}
              {inlineCode ? (
                <span className="pvr-prefix-label">
                  <strong>{prefix}</strong>
                  <small>
                    {prefix === "BSIC"
                      ? "BASIC"
                      : prefix === "PRX0"
                        ? "PRO"
                        : prefix === "VIPX"
                          ? "VIP"
                          : "SPECIAL"}
                  </small>
                </span>
              ) : (
                <span>{prefix}</span>
              )}

              <i aria-hidden="true" />
            </button>
            <div
              className="pvr-direct-prefix-menu"
              hidden={inlineCode && !prefixMenuOpen}
              role="listbox"
              aria-label="Access code prefix options">
              {(["BSIC", "PRX0", "VIPX", "SPCL"] as const)
                .filter((plan) => plan !== prefix)
                .map((plan) => (
                  <button
                    key={plan}
                    type="button"
                    role="option"
                    aria-selected={prefix === plan}
                    className={`pvr-plan-prefix-art ${prefix === plan ? "is-selected" : ""}`}
                    data-plan-prefix={plan}
                    onClick={() => {
                      setPrefix(plan);
                      setSuffix("");
                      setPrefixMenuOpen(false);
                      setError("");
                      setNotice("");
                    }}>
                    {plan === "PRX0" && prefixMenuOpen && inlineActive && !reducedMotion && (
                      <video
                        className="pvr-plan-prefix-video"
                        src="/assets/FX-Y24V01.mp4"
                        poster="/icon7.png"
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        aria-hidden="true"
                      />
                    )}
                    {inlineCode ? (
                      <span className="pvr-prefix-label">
                        <strong>{plan}</strong>
                        <small>
                          {plan === "BSIC"
                            ? "BASIC"
                            : plan === "PRX0"
                              ? "PRO"
                              : plan === "VIPX"
                                ? "VIP"
                                : "SPECIAL"}
                        </small>
                      </span>
                    ) : (
                      <span>{plan}</span>
                    )}
                  </button>
                ))}
            </div>
          </div>
          <span className="pvr-direct-code-emoji" aria-hidden="true">
            {prefix === "BSIC" ? "🌹" : prefix === "PRX0" ? "🔥" : prefix === "VIPX" ? "👑" : "✦"}
          </span>
          <input
            type="text"
            value={suffix}
            onChange={(event) => {
              setSuffix(event.target.value.toUpperCase());
              setNotice("");
            }}
            placeholder="CODE"
            maxLength={4}
            autoCapitalize="characters"
            autoComplete="off"
            onPaste={(event) => {
              const pasted = event.clipboardData
                .getData("text")
                .trim()
                .toUpperCase()
                .replace(/\s+/g, "");
              const full = pasted.match(/^(BSIC|PRX0|VIPX|SPCL)-?([A-HJ-NP-Z2-9]{4})$/);
              if (!full) return;
              event.preventDefault();
              setPrefix(full[1]);
              setSuffix(full[2]);
              setError("");
              setNotice("");
            }}
            disabled={loading || attempts >= MAX_ATTEMPTS}
            aria-label="Access code suffix; paste the full code to auto-select its plan"
          />
        </div>
        <button
          type="submit"
          className={`pvr-direct-code-enter ${suffix.length === 4 ? "is-on" : "is-off"}`}
          data-prefix={prefix}
          disabled={loading || attempts >= MAX_ATTEMPTS}>
          {loading ? "VERIFYING…" : "ENTER"}
        </button>
      </div>
      {error && (
        <p className="pvr-direct-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="pvr-direct-notice" role="status">
          {notice}
        </p>
      )}
      <small className="pvr-direct-attempts">
        {attempts >= MAX_ATTEMPTS
          ? "ACCESS TEMPORARILY LOCKED · REFRESH TO TRY AGAIN"
          : `${MAX_ATTEMPTS - attempts} ATTEMPTS AVAILABLE`}
      </small>
    </form>
  );
  if (inlineCode) {
    return (
      <div className="pvr-direct-card pvr-inline-code">
        <div className="pvr-direct-secondary-stage is-open">{codeEntry}</div>
      </div>
    );
  }
  return (
    <motion.main
      className={embeddedChooser ? "pvr-direct-gate pvr-direct-gate--embedded" : "pvr-direct-gate"}
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reducedMotion ? 0 : 0.3 }}>
      <motion.section
        className={`pvr-direct-card ${paidCodeFirst ? "is-paid-chooser" : ""} ${paidCodeFirst && secondaryMode === "none" ? "is-chooser-home" : ""}`}
        transformTemplate={(_, generated) =>
          `var(--fx-gate-base-transform) ${generated === "none" ? "" : generated}`
        }
        initial={reducedMotion ? false : { opacity: 0, y: 48, scale: 0.94, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: reducedMotion ? 0 : 0.75, ease: EASE }}>
        <motion.div
          className="fx-gate-content"
          variants={stagger(0.12, 0.18)}
          initial={reducedMotion ? false : "hidden"}
          animate="show">
          {/* One unified backdrop: wallpaperGeneral.png is applied to the card in CSS. */}
          {/* ═════════ HEADER ═════════ */}
          <motion.header
            className="pvr-direct-head"
            variants={reducedMotion ? { hidden: {}, show: {} } : gateBlock}>
            <span>USER FX · PRIVATE CLUB</span>
            <strong>PRIVATE ROOM</strong>
            <small>CODED ACCESS</small>
          </motion.header>
          {/* ═════════ COPY ═════════ */}
          <motion.div
            className="pvr-direct-copy"
            variants={reducedMotion ? { hidden: {}, show: {} } : gateBlock}>
            <h1>
              {paidCodeFirst ? (
                secondaryMode === "plans" ? (
                  <>
                    CHOOSE YOUR
                    <br />
                    <em>ACCESS PLAN</em>
                  </>
                ) : (
                  <>
                    ENTER YOUR
                    <br />
                    <em>ACCESS CODE</em>
                  </>
                )
              ) : (
                <>
                  ᴇɴᴛᴇʀ ᴡɪᴛʜ
                  <br />
                  <em>𝕋𝐄𝐋𝐄𝐆𝐑𝐀𝐌</em>
                </>
              )}
            </h1>
            <p>
              {paidCodeFirst
                ? "Enter the code @User18Fx_bot sent after your Telegram Stars payment."
                : "Are you a special user? Enter your Telegram username to continue."}
            </p>
          </motion.div>
          {/* ═════════ BLOQUE PRINCIPAL: TELEGRAM ═════════ */}
          {!paidCodeFirst && (
            <motion.div
              key={`${telegramVerified}-${verifiedStage}`}
              className="fx-gate-step"
              initial={reducedMotion ? false : { opacity: 0, y: 22, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{
                duration: reducedMotion ? 0 : 0.55,
                delay: reducedMotion ? 0 : 0.16,
                ease: EASE,
              }}>
              {!telegramVerified ? (
                <section className="pvr-direct-verified-zone">
                  {/* ───── PANEL TEEGRAM ───── */}

                  <section className="pvr-direct-telegram-panel is-primary">
                    <header>
                      <span>
                        <b>·TELEGRAM IDENTITY·</b>
                      </span>
                      <strong>ENTER YOUR USERNAME</strong>
                    </header>
                    <form className="pvr-direct-telegram-form" onSubmit={handleTelegramSubmit}>
                      <div className="pvr-direct-username">
                        <button
                          type="button"
                          className={`pvr-direct-telegram-remember ${usernameRemembered ? "is-saved" : ""}`}
                          onClick={() => rememberTelegramUsername()}
                          disabled={telegramLoading || specialLoading}
                          aria-label="Remember Telegram username"
                          title="Remember username">
                          <span>
                          @
                          </span>
                        </button>
                        <input
                          type="text"
                          value={telegramUsername.replace(/^@/, "")}
                          onChange={(event) => {
                            setTelegramUsername(event.target.value);
                            setTelegramVerified(false);
                            setUsernameRemembered(false);
                            setSpecialCode("");
                            setTelegramError("");
                            setNotice("");
                          }}
                          placeholder="username"
                          maxLength={32}
                          autoCapitalize="none"
                          autoCorrect="off"
                          autoComplete="off"
                          spellCheck={false}
                          disabled={telegramLoading || specialLoading}
                          aria-label="Telegram username"
                        />
                        <button type="submit" disabled={telegramLoading || specialLoading}>
                          {telegramLoading ? "CHECKING…" : "VERIFY USER"}
                        </button>
                      </div>
                    </form>
                    {telegramError && (
                      <p className="pvr-direct-telegram-error" role="alert">
                        {telegramError}
                      </p>
                    )}
                    {notice && (
                      <p className="pvr-direct-notice" role="status">
                        {notice}
                      </p>
                    )}
                  </section>
                  {/* ───── SEPARADOR “ALREADY HAVE ACCESS?” ───── */}
                  <div className="pvr-direct-method-label" aria-hidden="true">
                    <span />
                    <strong>ALREADY HAVE ACCESS?</strong>
                    <span />
                  </div>
                  {/* ───── BOTONES DE OPCIONES ADICIONALES ───── */}
                  <div className="pvr-direct-secondary-actions">
                    <button
                      type="button"
                      className={`pvr-direct-has-code ${secondaryMode === "code" ? "is-active" : ""}`}
                      onClick={() => toggleSecondaryMode("code")}
                      aria-expanded={secondaryMode === "code"}>
                      <span className="pvr-direct-action-text">ALREADY GOT CODE</span>
                    </button>
                    <button
                      type="button"
                      className={`pvr-direct-get-code ${secondaryMode === "plans" ? "is-active" : ""}`}
                      onClick={() => toggleSecondaryMode("plans")}
                      aria-expanded={secondaryMode === "plans"}>
                      <span className="pvr-direct-action-text">GET MY CODE</span>
                    </button>
                  </div>
                </section>
              ) : verifiedStage === "granted" ? (
                /* ═════════ USUARIO VERIFICADO (SPECIAL CODE) ═════════ */
                <section
                  className={`pvr-direct-granted ${returningIdentityRef.current ? "is-code-entry" : ""}`}
                  aria-live="polite">
                  <div className="pvr-direct-granted-check">
                    <img src="/assets/iconos/ok.png" alt="" aria-hidden="true" />
                  </div>
                  <strong>YOU'VE BEEN SELECTED</strong>
                  <span className="pvr-direct-granted-user">WELCOME {telegramUsername}</span>
                  <p className="pvr-direct-granted-message">
                    You were selected for early access to our new videocall platform. Tap the green
                    button below to get your FREE access code.
                  </p>
                  {returningIdentityRef.current ? (
                    /* ───── FORMULARIO SPCL CODE ───── */
                    <form className="pvr-direct-granted-code" onSubmit={handleSpecialSubmit}>
                      <div className="pvr-direct-granted-code-row">
                        <b>SPCL</b>
                        <i>—</i>
                        <div className="pvr-direct-granted-code-field">
                          <input
                            type="text"
                            value={specialCode}
                            onChange={(event) => {
                              setSpecialCode(normalizeSpecialSuffix(event.target.value));
                              setTelegramError("");
                            }}
                            placeholder="CODE"
                            maxLength={4}
                            autoCapitalize="characters"
                            autoComplete="off"
                            disabled={specialLoading}
                            aria-label="Special access code"
                          />
                          <button
                            type="button"
                            className="pvr-direct-granted-paste"
                            onClick={handleSpecialPaste}
                            disabled={specialLoading}>
                            PASTE
                          </button>
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="pvr-direct-granted-enter"
                        disabled={specialLoading || specialCode.length !== 4}>
                        {specialLoading ? "VERIFYING…" : "VERIFY & ENTER"}
                      </button>
                    </form>
                  ) : (
                    /* ───── BOTÓN SPECIAL CODE (TELEGRAM) ───── */
                    <button
                      type="button"
                      className="pvr-direct-granted-special buttonupgrade"
                      onClick={() => openTelegramLink("https://t.me/User18Fx_bot?start=identity")}>
                      <svg
                        viewBox="0 0 36 24"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true">
                        <path d="m18 0 8 12 10-8-4 20H4L0 4l10 8 8-12z" />
                      </svg>
                      <span>
                        ꜱᴘᴇᴄɪᴀʟ
                        <br />
                        ᴄᴏᴅᴇ
                      </span>
                    </button>
                  )}
                  {!returningIdentityRef.current && (
                    <button
                      type="button"
                      className="pvr-direct-open-special-entry"
                      onClick={() => {
                        setVerifiedStage("actions");
                        setTelegramError("");
                      }}>
                      I HAVE A SPECIAL CODE
                    </button>
                  )}
                  {telegramError && (
                    <p className="pvr-direct-granted-error" role="alert">
                      {telegramError}
                    </p>
                  )}
                  {notice && (
                    <p className="pvr-direct-notice" role="status">
                      {notice}
                    </p>
                  )}
                </section>
              ) : (
                /* ═════════ YA VERIFICADO, MOSTRAR SPECIAL ACCESS ═════════ */
                <section className="pvr-direct-verified-zone">
                  {/* Verified Telegram username panel */}
                  <section className="pvr-direct-telegram-panel is-primary is-verified-panel">
                    <header>
                      <span>
                        <b>·TELEGRAM IDENTITY·</b>
                      </span>
                      <strong>USERNAME VERIFIED</strong>
                    </header>
                    <div className="pvr-direct-username is-verified">
                      <button
                        type="button"
                        className="pvr-direct-telegram-remember is-saved"
                        onClick={() => rememberTelegramUsername()}
                        aria-label="Remember Telegram username"
                        title="Username remembered">
                        <span>@</span>
                      </button>
                      <input
                        type="text"
                        value={telegramUsername.replace(/^@/, "")}
                        readOnly
                        aria-label="Verified Telegram username"
                      />
                      <button type="button" disabled>
                        VERIFIED
                      </button>
                    </div>
                  </section>
                  {/* Special access button and code form */}
                  <div className="pvr-direct-special-access">
                    <button
                      type="button"
                      className="pvr-direct-special-launcher"
                      onClick={() => openTelegramLink("https://t.me/User18Fx_bot?start=identity")}>
                      <img src="/assets/iconos/corona.png" alt="" aria-hidden="true" />
                      <span>
                        <small>STEP 02 · TELEGRAM</small>
                        <strong>GET SPECIAL CODE</strong>
                      </span>
                      <i>↗</i>
                    </button>
                    <form className="pvr-direct-special-form" onSubmit={handleSpecialSubmit}>
                      <div className="pvr-direct-special-input">
                        <span>SPCL</span>
                        <i>—</i>
                        <div className="pvr-direct-special-code-field">
                          <input
                            type="text"
                            value={specialCode}
                            onChange={(event) => {
                              setSpecialCode(normalizeSpecialSuffix(event.target.value));
                              setTelegramError("");
                            }}
                            placeholder="CODE"
                            maxLength={4}
                            autoCapitalize="characters"
                            autoComplete="off"
                            disabled={specialLoading}
                            aria-label="Special access code"
                          />
                          <button
                            type="button"
                            className="pvr-direct-special-paste"
                            onClick={handleSpecialPaste}
                            disabled={specialLoading}>
                            PASTE
                          </button>
                        </div>
                      </div>

                      <button type="submit" disabled={specialLoading || specialCode.length !== 4}>
                        {specialLoading ? "VERIFYING…" : "VERIFY & ENTER"}
                      </button>
                    </form>
                  </div>
                  {telegramError && (
                    <p className="pvr-direct-telegram-error" role="alert">
                      {telegramError}
                    </p>
                  )}
                </section>
              )}
            </motion.div>
          )}
          {/* ═════════ PANELES SECUNDARIOS (CÓDIGO / PLANES) ═════════ */}
          {paidCodeFirst && (
            <>
              <div
                className="pvr-direct-secondary-actions"
                role="group"
                aria-label="Access code options">
                <button
                  type="button"
                  className={`pvr-direct-has-code ${secondaryMode === "code" ? "is-active" : ""}`}
                  onClick={() => {
                    setSecondaryMode("code");
                    setError("");
                  }}
                  aria-pressed={secondaryMode === "code"}>
                  <span className="pvr-direct-action-text">ALREADY GOT CODE</span>
                </button>
                <button
                  type="button"
                  className={`pvr-direct-get-code ${secondaryMode === "plans" ? "is-active" : ""}`}
                  onClick={() => {
                    setSecondaryMode("plans");
                    setError("");
                  }}
                  aria-pressed={secondaryMode === "plans"}>
                  <span className="pvr-direct-action-text">GET MY CODE</span>
                </button>
              </div>
              <p className="pvr-direct-paid-code-note">
                {secondaryMode === "plans"
                  ? "Choose your plan below. Tap PAY to open Telegram, then return with your code."
                  : "Select your plan prefix and enter the code received after payment."}
              </p>
            </>
          )}

          <div
            className={`pvr-direct-secondary-stage ${secondaryMode !== "none" ? "is-open" : ""}`}>
            {secondaryMode === "code" && codeEntry}

            {secondaryMode === "plans" && (
              /* ───── PANEL “GET MY CODE” (PLANES) ───── */

              <section
                className="pvr-direct-plans pvr-direct-secondary-panel"
                aria-label="Choose access plan">
                {ACCESS_PLANS.map((plan) => (
                  <article
                    key={plan.id}
                    className={`pvr-direct-plan is-${plan.id} ${selectedPlan === plan.id ? "is-selected" : ""}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedPlan(plan.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedPlan(plan.id);
                      }
                    }}>
                    <span className="pvr-direct-plan-emoji" aria-hidden="true">
                      {plan.emoji}
                    </span>

                    <span className="pvr-direct-plan-info">
                      <strong>{plan.name}</strong>

                      <small className="pvr-direct-plan-prefix">{plan.prefix}</small>

                      <small className="pvr-direct-plan-price">✦ {plan.stars}</small>
                    </span>

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedPlan(plan.id);
                        openTelegramLink(`https://t.me/User18Fx_bot?start=pay_${plan.id}`);
                      }}>
                      PAY
                    </button>
                  </article>
                ))}
              </section>
            )}
          </div>

          {/* ═════════ FOOTER ═════════ */}

          <footer className="pvr-direct-foot fx-tight-footer">
            <button
              type="button"
              onClick={() => {
                if (telegramVerified) {
                  setTelegramVerified(false);
                  setVerifiedStage("idle");
                  setSpecialCode("");
                  setTelegramError("");
                  setSecondaryMode("none");
                } else if (onRequestClose) {
                  onRequestClose();
                } else {
                  window.location.hash = "#/";
                }
              }}>
              ← BACK
            </button>

            <button
              type="button"
              onClick={() => openTelegramLink("https://t.me/User18Fx_bot?start=support")}>
              NEED HELP?
            </button>
          </footer>
        </motion.div>
      </motion.section>
    </motion.main>
  );
}
