"use client";

import type { ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { fxTheme } from "../../themes/fx.js";
import "@astryxdesign/core/astryx.css";
import "../../themes/fx.css";

export default function FXThemeProvider({ children }: { children: ReactNode }) {
return (
<Theme theme={fxTheme} mode="dark">
{children}
</Theme>
);
}
