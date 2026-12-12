"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import "./RobotGuide.css";

type Props = {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  size?: number;
  jumpFrom?: { x: number; y: number };
};

export default function RobotGuide({ inputRef, value, size = 24, jumpFrom }: Props) {
  const gradientId = useId();
  const gapAfterUsername = 16;
  const [offset, setOffset] = useState<number | null>(null);
  const robotRef = useRef<HTMLSpanElement>(null);
  const playedJump = useRef<typeof jumpFrom>(undefined);

  const [departing, setDeparting] = useState(false);

  useEffect(() => {
    setDeparting(false);
    const timer = window.setTimeout(() => setDeparting(true), 2000);
    return () => window.clearTimeout(timer);
  }, [value]);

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
      const end = input.clientWidth - size - 8;
      const letterSpacing = parseFloat(style.letterSpacing) || 0;
      const textWidth = context.measureText(text).width + text.length * letterSpacing;
      setOffset(Math.max(0, jumpFrom ? end : Math.min(end, start + textWidth - input.scrollLeft + gapAfterUsername)));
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
  }, [inputRef, value, size, jumpFrom]);

  useLayoutEffect(() => {
    const robot = robotRef.current;
    if (!robot || offset === null || !jumpFrom || playedJump.current === jumpFrom) return;
    playedJump.current = jumpFrom;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const destination = robot.getBoundingClientRect();
    const x = jumpFrom.x - destination.left;
    const y = jumpFrom.y - destination.top;
    // fxSoftLanding
    const frames = Array.from({ length: 49 }, (_, i) => {
      const t = i / 48;
      const u = Math.min(1, t / .86);
      const drift = u * u * (3 - 2 * u);
      const fall = u * u * u * (10 - 15 * u + 6 * u * u);
      const lift = 10 * Math.sin(Math.PI * u) ** 2;
      const settle = t > .86 ? 1.6 * Math.sin(Math.PI * (t - .86) / .14) ** 2 : 0;
      const dx = x * (1 - drift) + 5 * Math.sin(Math.PI * drift);
      const dy = y * (1 - fall) - lift - settle;
      return { transform: "translate(" + dx + "px," + dy + "px) rotate(" + (3 * Math.sin(Math.PI * drift)) + "deg)" };
    });
    robot.animate(frames, { duration: 690, easing: "linear" });
  }, [jumpFrom, offset]);

  return (
    <span ref={robotRef} className="rbg-robot" data-fx-robot-guide="" data-spcl={!!jumpFrom} data-departing={departing} aria-hidden="true"
      style={{ "--rbg-size": `${size}px`, "--rbg-x": `${offset ?? gapAfterUsername}px` } as CSSProperties}>
      <svg viewBox="0 0 48 48" className="rbg-svg">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="82%" y2="100%">
            <stop offset="0" stopColor="#d1fffc" />
            <stop offset=".47" stopColor="#83c7ca" />
            <stop offset="1" stopColor="#397885" />
          </linearGradient>
        </defs>
        <ellipse cx="23" cy="45" rx="18" ry="2" fill="#031017" opacity=".55" />
        <path d="M19 13q0-6 5-6t5 6" fill="#6952a2" />
        <circle cx="24" cy="6" r="4.5" fill="#ffab32" className="rbg-led" />
        <circle cx="22.7" cy="4.5" r="1.3" fill="#ffe5a3" />
        <g className="rbg-front">
          <rect x="4" y="23" width="7" height="11" rx="2.5" fill="#ed554d" />
          <rect x="37" y="23" width="7" height="11" rx="2.5" fill="#ed554d" />
          <rect x="8" y="13" width="32" height="30" rx="8" fill={`url(#${gradientId})`} stroke="#24616d" strokeWidth="1.3" />
          <path d="M13 17h21" stroke="#e0fffa" strokeWidth="1.1" opacity=".72" />
          <g className="rbg-eyes">
            <circle cx="18" cy="25" r="5" fill="#1f9ac5" />
            <circle cx="30" cy="25" r="5" fill="#1f9ac5" />
            <circle cx="18" cy="25" r="3.5" fill="#f1fffc" />
            <circle cx="30" cy="25" r="3.5" fill="#f1fffc" />
            <circle cx="18" cy="25" r="1.8" fill="#11283b" />
            <circle cx="30" cy="25" r="1.8" fill="#11283b" />
          </g>
          <rect x="19" y="34" width="10" height="4" rx="1.2" fill="#f4ffff" stroke="#193b49" />
          <path d="M22.4 34.5v3m3.2-3v3" stroke="#193b49" strokeWidth=".8" />
        </g>
        <g className="rbg-profile">
          <path d="m38 25 8 5-8 5" fill="#f0564b" stroke="#a32f3d" strokeWidth="1.2" />
          <path d="M8 13h23a9 9 0 0 1 9 9v13a8 8 0 0 1-8 8H8Z"
            fill={`url(#${gradientId})`} stroke="#24616d" strokeWidth="1.3" />
          <path d="M9 14h7v28H9" fill="#1b5968" opacity=".28" />
          <path d="M10 15h21a7 7 0 0 1 6 3" fill="none" stroke="#e0fffa" strokeWidth="1.1" opacity=".72" />
          <rect x="17" y="24" width="6" height="13" rx="3" fill="#ed554d" />
          <path d="M19 27v7" stroke="#98383b" strokeWidth="1.4" strokeLinecap="round" />
          <g className="rbg-eyes">
            <circle cx="32" cy="25" r="6" fill="#1f9ac5" />
            <circle cx="32" cy="25" r="4.3" fill="#f1fffc" />
            <circle cx="33.4" cy="24.8" r="2.2" fill="#11283b" />
            <circle cx="34" cy="24" r=".62" fill="white" />
          </g>
          <g className="rbg-mouth">
            <rect x="29" y="34" width="11" height="5" rx="1" fill="#f4ffff" stroke="#193b49" strokeWidth="1.2" />
            <path d="M32 35v3m2.6-3v3m2.6-3v3" stroke="#193b49" strokeWidth=".8" />
          </g>
        </g>
        <g className="rbg-pointing-hand">
          <g transform="translate(48 0) scale(-1 1)" stroke="#16495f" strokeWidth="1.1" strokeLinejoin="round">
            <path fill="#9edce2" d="M14 36h-3l-2-2-2 1 1 3H3l-2 2 2 2h5l2 3h4l3-2v-4z" />
            <path fill="none" d="M5 38v4m5-2h3m-2 2h3" />
            <circle cx="15" cy="40" r="1.25" fill="#d1ff71" />
          </g>
        </g>
      </svg>
    </span>
  );
}
