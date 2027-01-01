# Changelog
## 2026-12-13
- Integrated six FX-ROOMCALL commits.
- Preserved Astryx dependencies.
- Fixed nullable useParams in app/room/[id]/page.tsx.
- Production build passed.
- Initialized FX-MEMORY V1.

- FX-ROOMCALL PRO phase 1: preserve original shell; compact studio controls; persistent audiovisual preferences and selectable FPS; live status requires active media. Local validation pending.

## 2026-12-30
- FX-Call: overlay camera controls, CC shortcut and room media tray. Present one of three videos (up to 480 seconds each) or five images using the LiveKit screen slot. Reactions use existing chat permissions.
- Local production build and browser checks passed. Two-device LiveKit and speech provider verification pending.
- Home: level the Midnight crown on entry and ease it opposite the pointer. Restore the earlier interactive turquoise particle crown in the second scene.
- Keep Home, Inside, Protocol and Access visible at narrow widths. Fit Explore & Access to viewport height with overflow available for large text. Production build, Astryx and responsive browser checks passed.
- Welcome crown floats more with scroll and holds its pose on mesh hover. Drag and keyboard controls remain available. Respect reduced motion.
- Explore & Access pairs the crown with the heading, keeps the three choices above the active pane, and reflows on narrow screens. Verified motion, seven viewport sizes, the five FAQ entries, production build and Astryx checks.
- Replaced the Explore & Access menu with an interactive Private Room foyer. The office links to the existing private gate, the gallery uses the four public Inside photos, and #explore opens the scene directly. Preserved the access form, FAQ, header controls and site links.
- Checked the production build, Astryx diagnostics, viewport fit, touch gestures, keyboard controls and both menu entry points. No authentication changes.
- Explore & Access now uses the four public Inside photographs in the foyer background, including the small office prints. Matched the interactive frames to the background and retained the original full-size photos for viewing.

## 2026-12-31
- AccessHub: annotated the 258 CSS rules and their dimensions in Spanish. Removing the new comments restores the original production stylesheet byte for byte. No changes to selectors, declarations or application logic.

## 2027-01-01
- FX-Call: explicit studio sign-out now waits for the identity and access session endpoints. OUT still leaves the studio without signing out. The video camera opens the membership cards for visitors.
- Welcome: suspend the Midnight GLB from a virtual pivot, with damped front-to-back swing and opposite mouse response. Keep hover hold, scroll release, drag, keyboard, reduced motion and the separate particle stage. Checked 30/60/120 Hz and projected GLB bounds.

- FX-Call: confirmed sign-out from the camera or studio opens the membership cards at /access#plans. OUT still returns home.
