import type { CSSProperties } from "react";
import "./FXHoverText.css";

/** Letter-by-letter rollover, preserving the parent link's accessible name and layout. */
export default function FXHoverText({ children }: { children: string }) {
  return (
    <span className="fx-hover-word">
      <span className="fx-hover-sr">{children}</span>
      <span className="fx-hover-mask" aria-hidden="true">
        {Array.from(children).map((letter, i) => (
          <span key={i} className="fx-hover-letter" style={{ "--fx-letter-delay": `${i * 28}ms` } as CSSProperties}>
            {letter === " " ? "\u00a0" : letter}
          </span>
        ))}
      </span>
    </span>
  );
}
