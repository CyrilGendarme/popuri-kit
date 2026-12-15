import { colors, spacing, radius } from "../tokens";

/** Family names to use in RN styles once `nativeFontAssets` are loaded with expo-font. */
export const nativeFonts = {
  display: "Staatliches",
  text: "DMSans",
  textBold: "DMSans-Bold",
} as const;

/** Pass to `useFonts(nativeFontAssets)` (expo-font) in App.tsx, before hiding the splash. */
export const nativeFontAssets = {
  Staatliches: require("../../fonts/Staatliches-Regular.ttf"),
  DMSans: require("../../fonts/DMSans-Regular.ttf"),
  "DMSans-Bold": require("../../fonts/DMSans-Bold.ttf"),
};

/** React Native theme of every Popuri mobile app. */
export const nativeTheme = {
  colors,
  spacing,
  radius,
  fonts: nativeFonts,
  text: {
    title: { fontFamily: nativeFonts.display, fontSize: 28, letterSpacing: 2.8, color: colors.textBright, textTransform: "uppercase" as const },
    heading: { fontFamily: nativeFonts.display, fontSize: 20, letterSpacing: 2, color: colors.textBright, textTransform: "uppercase" as const },
    body: { fontFamily: nativeFonts.text, fontSize: 15, color: colors.text },
    dim: { fontFamily: nativeFonts.text, fontSize: 13, color: colors.textDim },
  },
} as const;
