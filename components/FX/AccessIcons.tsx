import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

export function CrownRoseIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" width="32" height="32" viewBox="0 0 36 36"
      fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" {...props}>
      <image href="/assets/fx-midnight-icon.webp" x="4" y="-2" width="28" height="21" />
      <path stroke="#46d7ac" d="M18 26v8m0-2q-8 0-11-6 7 0 11 6Zm0 0q8 0 11-6-7 0-11 6Z" />
      <g stroke="#ff6686" fill="#510f30" strokeWidth="1.5">
        <path d="M12 18c0-7 12-7 12 0l-6 6Z" />
        <path d="M11 17q9 1 10 9-10 1-10-9Z" />
        <path d="M25 17q-9 2-10 9 10 1 10-9Z" />
      </g>
    </svg>
  );
}

export function VideoCallIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="2" y="6.5" width="19" height="19" rx="5" />
      <path d="m21 13 8-5v16l-8-5" />
      <circle cx="11.5" cy="13" r="2.7" />
      <path d="M6.5 21c1-5 9-5 10 0" />
    </svg>
  );
}
