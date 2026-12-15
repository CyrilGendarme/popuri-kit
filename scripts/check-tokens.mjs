// Compares src/tokens.ts colours with a qt_ui_kit theme.py (source of truth of the PyQt apps).
// Usage: node scripts/check-tokens.mjs [path/to/qt_ui_kit/theme.py]
import { readFileSync } from "node:fs";

const themePy = process.argv[2] ?? "../live-voice-enhancer/libs/tkinter-ui-kit/qt_ui_kit/theme.py";
const map = { BG: "bg", BG_PANEL: "panel", BG_CARD: "surface", BG_INPUT: "input", BG_HOVER: "hover", BORDER: "border", SEPARATOR: "separator", ACCENT: "accent", ACCENT_HOVER: "accentHover", ACCENT_DIM: "accentDim", ACCENT_TEXT: "accentText", FG_BRIGHT: "textBright", FG: "text", FG_DIM: "textDim", FG_DISABLED: "textDisabled", SUCCESS: "success", WARNING: "warning", DANGER: "danger" };
const py = Object.fromEntries([...readFileSync(themePy, "utf8").matchAll(/^([A-Z_]+)\s*=\s*"(#[0-9A-Fa-f]{6})"/gm)].map((m) => [m[1], m[2].toUpperCase()]));
const ts = Object.fromEntries([...readFileSync(new URL("../src/tokens.ts", import.meta.url), "utf8").matchAll(/^\s*(\w+): "(#[0-9A-Fa-f]{6})"/gm)].map((m) => [m[1], m[2].toUpperCase()]));
let bad = 0;
for (const [pyName, tsName] of Object.entries(map)) {
  if (py[pyName] !== ts[tsName]) {
    console.error(`${pyName} ${py[pyName]} != ${tsName} ${ts[tsName]}`);
    bad++;
  }
}
console.log(bad ? `${bad} token(s) out of step` : "tokens in step with theme.py");
process.exit(bad ? 1 : 0);
