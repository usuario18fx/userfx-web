"use client";

import { useState, type ReactNode } from "react";
import "./CodeAccessFooter.css";

type CodeAccessFooterProps = {
  telegramForm: ReactNode;
  renderCodeForm: (active: boolean) => ReactNode;
  onGetCode: () => void;
};

/** Landing-only access choices. This does not authenticate the user. */
export default function CodeAccessFooter({ telegramForm, renderCodeForm, onGetCode }: CodeAccessFooterProps) {
  const [mode, setMode] = useState<"telegram" | "code" | null>(null);
  // Keep mounted forms (including attempts and input values) when switching tabs.
  const [opened, setOpened] = useState({ telegram: false, code: false });
  const toggle = (next: "telegram" | "code") => {
    setOpened((current) => current[next] ? current : { ...current, [next]: true });
    setMode((current) => current === next ? null : next);
  };
  return (
    <section className="fx-code-access-section" aria-labelledby="fx-code-access-title">
      <div className="fx-code-access-panel">
        <p className="fx-code-access-eyebrow">USER FX / PRIVATE ACCESS</p>
        <h2 id="fx-code-access-title">YOUR PRIVATE CODE.</h2>
        <p className="fx-code-access-description">
          Continue with Telegram or enter your existing private code.
        </p>
        <div className="fx-code-access-actions">
          <button
            type="button"
            className="fx-code-access-option fx-code-access-option--get"
            onClick={() => toggle("telegram")}
            aria-expanded={mode === "telegram"}
            aria-controls="fx-inline-telegram"
            aria-label="Verify your Telegram identity"
          >
            <span className="fx-code-access-number" aria-hidden="true">01</span>
            <strong>TELEGRAM</strong>
            <small>VERIFY YOUR IDENTITY</small>
            <span className="fx-code-access-arrow" aria-hidden="true">↗</span>
          </button>
          <button
            className="fx-code-access-option fx-code-access-option--got"
            type="button"
            onClick={() => toggle("code")}
            aria-expanded={mode === "code"}
            aria-controls="fx-inline-code"
            aria-label="Enter your existing private access code"
          >
            <span className="fx-code-access-number" aria-hidden="true">02</span>
            <strong>GOT A CODE</strong>
            <small>ENTER PRIVATE CODE</small>
            <span className="fx-code-access-arrow" aria-hidden="true">→</span>
          </button>
        </div>
        <div id="fx-inline-telegram" className="fx-code-access-inline" hidden={mode !== "telegram"}>
          {opened.telegram && telegramForm}
        </div>
        <div id="fx-inline-code" className="fx-code-access-inline" hidden={mode !== "code"}>
          {opened.code && renderCodeForm(mode === "code")}
        </div>
        <p className="fx-code-access-note">
          A valid code is required to unlock your private room.{" "}
          <button type="button" className="fx-code-access-get-link" onClick={onGetCode}>GET CODE</button>
        </p>
      </div>
    </section>
  );
}
