"use client";

import { useId, useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";
import "./RobotGuide.css";

type Props = {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  size?: number;
};

export default function RobotGuide({ inputRef, value, size = 24 }: Props) {
  const gradientId = useId();
  const [offset, setOffset] = useState(6);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    const context = document.createElement("canvas").getContext("2d");
    if (!context) return;

    function measure() {
      if (!input || !context) return;
      const inputStyle = getComputedStyle(input);
      const style = value ? inputStyle : getComputedStyle(input, "::placeholder");
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const text = value || input.placeholder;
      const start = input.clientLeft + (parseFloat(inputStyle.paddingLeft) || 0);
      const end = input.clientWidth - size - 6;
      const letterSpacing = parseFloat(style.letterSpacing) || 0;
      const textWidth = context.measureText(text).width + text.length * letterSpacing;
      setOffset(Math.max(0, Math.min(end, start + textWidth - input.scrollLeft + 6)));
    }

    const observer = new ResizeObserver(measure);
    observer.observe(input);
    input.addEventListener("scroll", measure);
    document.fonts?.addEventListener("loadingdone", measure);
    measure();

    return () => {
      observer.disconnect();
      input.removeEventListener("scroll", measure);
      document.fonts?.removeEventListener("loadingdone", measure);
    };
  }, [inputRef, value, size]);

  return (
    <span className="rbg-robot" data-fx-robot-guide="" aria-hidden="true"
      style={{ "--rbg-size": `${size}px`, "--rbg-x": `${offset}px` } as CSSProperties}>
      <svg viewBox="0 0 48 48" className="rbg-svg">
        <line x1="24" y1="4" x2="24" y2="11" stroke="#2aabee" strokeWidth="2" />
        <circle cx="24" cy="4" r="2.6" fill="#b6ff00" className="rbg-led" />
        <rect x="3" y="21" width="5" height="10" rx="2" fill="#1c7fb8" />
        <rect x="40" y="21" width="5" height="10" rx="2" fill="#1c7fb8" />
        <rect x="7" y="11" width="34" height="28" rx="9" fill="#2aabee" />
        <rect x="7" y="11" width="34" height="28" rx="9" fill={`url(#${gradientId})`} />
        <rect x="12" y="18" width="24" height="13" rx="6.5" fill="#06121c" />
        <g className="rbg-eyes" fill="#b6ff00">
          <circle cx="19" cy="24.5" r="2.8" />
          <circle cx="29" cy="24.5" r="2.8" />
        </g>
        <rect x="20" y="34" width="8" height="2" rx="1" fill="#0b4a70" />
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </span>
  );
}
