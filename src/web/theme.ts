import { createTheme, DEFAULT_THEME, type CSSVariablesResolver, type MantineColorsTuple } from "@mantine/core";
import { colors, fonts } from "../tokens";

// Accent: ACCENT at 6, ACCENT_HOVER at 5, ACCENT_DIM at 8, ACCENT_TEXT at 4
const brand: MantineColorsTuple = ["#FCE8EB", "#F6C3CB", "#F08D9C", "#EC6A7E", colors.accentText, colors.accentHover, colors.accent, "#A81128", colors.accentDim, "#5E0A17"];
// Dark surfaces/text: FG 0, FG_DIM 2, FG_DISABLED 3, BORDER 4, BG_HOVER 5, BG_CARD 6, BG 7
const dark: MantineColorsTuple = [colors.text, "#C4C4C4", colors.textDim, colors.textDisabled, colors.border, colors.hover, colors.surface, colors.bg, "#0C0C0C", "#080808"];

/** Mantine 8 theme of every Popuri web / desktop app. Use with `defaultColorScheme="dark"`. */
export const mantineTheme = createTheme({
  autoContrast: true,
  focusRing: "auto",
  respectReducedMotion: true,
  defaultRadius: 0,
  cursorType: "pointer",
  fontFamily: `"${fonts.text}", sans-serif`,
  fontFamilyMonospace: fonts.mono,
  headings: { fontFamily: `${fonts.display}, sans-serif`, fontWeight: "400" },
  colors: { ...DEFAULT_THEME.colors, brand, dark },
  primaryColor: "brand",
  primaryShade: { light: 6, dark: 6 },
  luminanceThreshold: 0.3,
  components: {
    Tooltip: { defaultProps: { openDelay: 600 } },
    Title: { styles: { root: { letterSpacing: `${fonts.displayLetterSpacingEm}em`, textTransform: "uppercase" } } },
  },
});

/** Contrast fixes (Mantine's default "dimmed" fails WCAG AA) and the brand background. */
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: { "--mantine-color-dimmed": "var(--mantine-color-gray-7)" },
  dark: {
    "--mantine-color-dimmed": "var(--mantine-color-dark-2)",
    "--mantine-color-body": colors.bg,
    "--mantine-color-text": colors.text,
    "--mantine-color-default-border": colors.border,
  },
});
