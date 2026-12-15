/**
 * Popuri design tokens, shared by every web, desktop and mobile app.
 *
 * Source of truth: tk-ui-kit-popuri `qt_ui_kit/theme.py` (the PyQt apps). Keep both in step:
 * `npm run check:tokens` compares this file with a local theme.py.
 */
export const colors = {
  bg: "#111111", //            BG
  panel: "#161616", //         BG_PANEL
  surface: "#1A1A1A", //       BG_CARD
  input: "#202020", //         BG_INPUT
  hover: "#262626", //         BG_HOVER
  border: "#2E2E2E", //        BORDER
  separator: "#242424", //     SEPARATOR

  accent: "#C4142F", //        ACCENT
  accentHover: "#DA1F3B", //   ACCENT_HOVER
  accentDim: "#8E0F22", //     ACCENT_DIM
  accentText: "#EA4A61", //    ACCENT_TEXT (small red text on bg, 4.5:1+)

  textBright: "#FFFFFF", //    FG_BRIGHT
  text: "#EDEDED", //          FG
  textDim: "#9A9A9A", //       FG_DIM
  textDisabled: "#5C5C5C", //  FG_DISABLED

  success: "#4CC38A",
  warning: "#E8A33D",
  danger: "#FF5A6E",
} as const;

/** Pixels, as SPACE_XS…SPACE_XL in the Qt kit. */
export const spacing = { xs: 4, sm: 8, md: 12, lg: 18, xl: 24 } as const;

/** The kit draws everything square. */
export const radius = 0;

export const fonts = {
  /** Titles, tabs, headings: all caps with wide tracking. */
  display: "Staatliches",
  text: "DM Sans",
  mono: "Consolas, Menlo, monospace",
  /** Staatliches letter spacing (Qt uses 110 % of the advance). */
  displayLetterSpacingEm: 0.1,
} as const;

/** Font files shipped in `fonts/` (paths relative to the package root). */
export const fontFiles = {
  Staatliches: "fonts/Staatliches-Regular.ttf",
  DMSans: "fonts/DMSans-Regular.ttf",
  "DMSans-Bold": "fonts/DMSans-Bold.ttf",
} as const;

export type PopuriColors = typeof colors;
