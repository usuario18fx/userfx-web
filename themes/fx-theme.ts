import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const fxTheme = defineTheme({
  name: "fx",
  extends: neutralTheme,
  radius: { base: 4, multiplier: 1 },
  tokens: {
    "--color-accent": ["#14213D", "#A77B50"],
    "--color-background-surface": ["#F5F5F5", "#14213D"],
  },
});
