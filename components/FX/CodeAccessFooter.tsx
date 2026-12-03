"use client";

import "./CodeAccessFooter.css";

type CodeAccessFooterProps = {
  onTelegram: () => void;
  onEnterCode: () => void;
  onGetCode: () => void;
};

/** Landing-only access choices. This does not authenticate the user. */
export default function CodeAccessFooter({ onTelegram, onEnterCode, onGetCode }: CodeAccessFooterProps) {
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
            onClick={onTelegram}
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
            onClick={onEnterCode}
            aria-label="Enter your existing private access code"
          >
            <span className="fx-code-access-number" aria-hidden="true">02</span>
            <strong>GOT A CODE</strong>
            <small>ENTER PRIVATE CODE</small>
            <span className="fx-code-access-arrow" aria-hidden="true">→</span>
          </button>
        </div>
        <button type="button" className="fx-code-access-get-link" onClick={onGetCode}>GET CODE</button>
        <p className="fx-code-access-note">A valid code is required to unlock your private room.</p>
      </div>
    </section>
  );
}
