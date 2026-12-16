// Popuri app icons: one glyph per app on the shared Popuri frame (#111 square, faint record grooves).
// Everything is drawn on a 1024 grid. `glyph(c)` returns SVG content; `c` holds the palette so the
// same drawing gives the colour icon and the monochrome (Android themed) layer.
//
//   c.fg     main strokes/fills (white)
//   c.accent Popuri red
//   c.cut    cut-outs, drawn in the background colour
//   c.dim(a) a grey of lightness a (0..1), for secondary lines

const RED = "#C4142F";
const BG = "#111111";
const WHITE = "#F2F2F2";

const palettes = {
  color: { fg: WHITE, accent: RED, cut: BG, dim: (a) => grey(a) },
  // monochrome: rendered white-on-black, then luminance becomes alpha
  mono: { fg: "#FFFFFF", accent: "#FFFFFF", cut: "#000000", dim: (a) => grey(a) },
};

function grey(a) {
  const v = Math.round(17 + (242 - 17) * a).toString(16).padStart(2, "0");
  return `#${v}${v}${v}`;
}

/** Point at `deg` clockwise from 12 o'clock. */
function polar(cx, cy, r, deg) {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
}
const f = (n) => Math.round(n * 10) / 10;
function arc(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${f(x0)} ${f(y0)} A${r} ${r} 0 ${large} 1 ${f(x1)} ${f(y1)}`;
}

/** Record seen from above: rim, grooves, red label, spindle hole. */
function record(c, cx, cy, r, { rim = 26, label = 0.34, grooves = 2 } = {}) {
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c.cut}" stroke="${c.fg}" stroke-width="${rim}"/>`;
  for (let i = 1; i <= grooves; i++) {
    const gr = r * (label + ((1 - label) * i) / (grooves + 1));
    s += `<circle cx="${cx}" cy="${cy}" r="${f(gr)}" fill="none" stroke="${c.dim(0.22)}" stroke-width="7"/>`;
  }
  s += `<circle cx="${cx}" cy="${cy}" r="${f(r * label)}" fill="${c.accent}"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${f(Math.max(8, r * 0.055))}" fill="${c.cut}"/>`;
  return s;
}

const glyphs = {
  popuri: (c) => record(c, 512, 512, 300, { rim: 30, label: 0.36, grooves: 3 }),

  // Microphone between enhanced sound waves.
  "live-voice-enhancer": (c) => {
    const cy = 420;
    const waves = [250, 330]
      .map((r) => `<path d="${arc(512, cy, r, 50, 130)}"/><path d="${arc(512, cy, r, 230, 310)}"/>`)
      .join("");
    return `<g transform="translate(0 34)">
  <g fill="none" stroke="${c.accent}" stroke-width="36" stroke-linecap="round">${waves}</g>
  <rect x="432" y="240" width="160" height="300" rx="80" fill="${c.fg}"/>
  <g stroke="${c.cut}" stroke-width="16" stroke-linecap="round">
    <line x1="470" y1="320" x2="554" y2="320"/><line x1="462" y1="370" x2="562" y2="370"/><line x1="462" y1="420" x2="562" y2="420"/>
  </g>
  <path d="M372 460 v20 a140 140 0 0 0 280 0 v-20" fill="none" stroke="${c.fg}" stroke-width="36" stroke-linecap="round"/>
  <line x1="512" y1="622" x2="512" y2="716" stroke="${c.fg}" stroke-width="36"/>
  <line x1="424" y1="734" x2="600" y2="734" stroke="${c.fg}" stroke-width="36" stroke-linecap="round"/>
</g>`;
  },

  // A sung waveform turning into piano-roll notes.
  "voice-to-midi-notes": (c) => {
    const grid = [300, 404, 508, 612, 716]
      .map((y) => `<line x1="530" y1="${y}" x2="880" y2="${y}"/>`)
      .join("");
    return `<g fill="none" stroke="${c.dim(0.2)}" stroke-width="8">${grid}</g>
<line x1="530" y1="300" x2="530" y2="716" stroke="${c.fg}" stroke-width="12"/>
<path d="M150 508 C192 300 238 300 280 508 S368 716 410 508 S462 404 490 456" fill="none" stroke="${c.fg}" stroke-width="46" stroke-linecap="round"/>
<g fill="${c.accent}">
  <rect x="568" y="514" width="130" height="92"/>
  <rect x="716" y="410" width="72" height="92"/>
  <rect x="806" y="306" width="74" height="92"/>
</g>`;
  },

  // A record bursting into an audio-reactive spectrum ring.
  "track-to-something": (c) => {
    let bars = "";
    const n = 40;
    for (let i = 0; i < n; i++) {
      const a = (360 / n) * i;
      const len = 46 + 64 * Math.abs(Math.sin(i * 0.71)) + 30 * Math.abs(Math.sin(i * 1.93 + 0.4));
      const [x0, y0] = polar(512, 512, 232, a);
      const [x1, y1] = polar(512, 512, 232 + len, a);
      bars += `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}"/>`;
    }
    return `<g stroke="${c.accent}" stroke-width="22" stroke-linecap="round">${bars}</g>
${record(c, 512, 512, 180, { rim: 28, label: 0.33, grooves: 2 })}`;
  },

  // A stack of sleeves with a new-release dot.
  followed: (c) => `<g transform="translate(512 512) scale(1.12) translate(-522 -476)">
  <rect x="402" y="236" width="360" height="360" fill="${c.cut}" stroke="${c.dim(0.3)}" stroke-width="22"/>
  <rect x="342" y="296" width="360" height="360" fill="${c.cut}" stroke="${c.dim(0.6)}" stroke-width="22"/>
  <rect x="282" y="356" width="360" height="360" fill="${c.fg}"/>
  <circle cx="462" cy="536" r="80" fill="${c.cut}"/>
  <circle cx="462" cy="536" r="46" fill="${c.accent}"/>
  <circle cx="462" cy="536" r="10" fill="${c.cut}"/>
  <circle cx="642" cy="356" r="74" fill="${c.accent}" stroke="${c.cut}" stroke-width="26"/>
</g>`,

  // Two decks, cue marks aligned.
  beatmatched: (c) => {
    const deck = (cx) => {
      const [x0, y0] = polar(cx, 512, 72, 0);
      const [x1, y1] = polar(cx, 512, 168, 0);
      return `${record(c, cx, 512, 176, { rim: 26, label: 0.33, grooves: 2 })}
<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="${c.fg}" stroke-width="22" stroke-linecap="round"/>`;
    };
    return `${deck(318)}${deck(706)}
<line x1="318" y1="276" x2="706" y2="276" stroke="${c.accent}" stroke-width="14" stroke-dasharray="1 34" stroke-linecap="round"/>`;
  },

  // The 45 rpm adapter inside a slowing-down rotation arrow.
  "easy-45-to-33": (c) => {
    const r = 300;
    const a0 = -140;
    const a1 = 150;
    const [px, py] = polar(512, 512, r, a1);
    const rad = (a1 * Math.PI) / 180;
    const n = [Math.sin(rad), -Math.cos(rad)];
    const t = [Math.cos(rad), Math.sin(rad)];
    const head = [
      [px + n[0] * 52, py + n[1] * 52],
      [px - n[0] * 52, py - n[1] * 52],
      [px + t[0] * 70, py + t[1] * 70],
    ]
      .map(([x, y]) => `${f(x)},${f(y)}`)
      .join(" ");
    const arms = [0, 120, 240]
      .map((a) => `<rect x="-40" y="-236" width="80" height="170" rx="40" transform="rotate(${a})"/>`)
      .join("");
    return `<circle cx="512" cy="512" r="224" fill="none" stroke="${c.dim(0.18)}" stroke-width="7"/>
<path d="${arc(512, 512, r, a0, a1)}" fill="none" stroke="${c.fg}" stroke-width="36"/>
<polygon points="${head}" fill="${c.fg}"/>
<g transform="translate(512 512)" fill="${c.accent}">
  <circle r="112"/>${arms}
  <circle r="38" fill="${c.cut}"/>
</g>`;
  },

  // A jog wheel and a stepped knob above a row of lit pads (MiniLab 3 driving rekordbox).
  "rekordjog-minilab": (c) => {
    const [kx, ky] = polar(712, 372, 70, 40);
    const pads = [0, 1, 2, 3]
      .map((i) => `<rect x="${244 + i * 140}" y="${652}" width="116" height="104" fill="${i === 0 || i === 2 ? c.accent : c.fg}"/>`)
      .join("");
    return `${record(c, 372, 372, 186, { rim: 26, label: 0.33, grooves: 2 })}
<circle cx="712" cy="372" r="108" fill="${c.cut}" stroke="${c.fg}" stroke-width="26"/>
<line x1="712" y1="372" x2="${f(kx)}" y2="${f(ky)}" stroke="${c.accent}" stroke-width="26" stroke-linecap="round"/>
<rect x="196" y="606" width="632" height="196" fill="${c.cut}" stroke="${c.dim(0.6)}" stroke-width="22"/>
${pads}`;
  },

  // A crate of records and a magnifier.
  "digger-helper": (c) => `<g transform="translate(512 512) scale(1.06) translate(-550 -550)">
  <rect x="262" y="330" width="420" height="230" fill="${c.cut}" stroke="${c.dim(0.3)}" stroke-width="18"/>
  <rect x="262" y="392" width="420" height="200" fill="${c.cut}" stroke="${c.dim(0.55)}" stroke-width="18"/>
  <rect x="262" y="454" width="420" height="160" fill="${c.cut}" stroke="${c.dim(0.85)}" stroke-width="18"/>
  <rect x="232" y="530" width="480" height="240" fill="${c.cut}" stroke="${c.fg}" stroke-width="30"/>
  <rect x="402" y="584" width="140" height="40" rx="20" fill="${c.fg}"/>
  <line x1="786" y1="506" x2="868" y2="588" stroke="${c.accent}" stroke-width="56" stroke-linecap="round"/>
  <circle cx="700" cy="420" r="116" fill="${c.cut}" stroke="${c.accent}" stroke-width="38"/>
</g>`,
};

/** The shared frame: dark square with faint record grooves. */
function frame(content, { grooves = true } = {}) {
  let rings = "";
  if (grooves) {
    for (let r = 120; r <= 700; r += 26) rings += `<circle cx="512" cy="512" r="${r}"/>`;
  }
  return `<rect width="1024" height="1024" fill="${BG}"/>
<g fill="none" stroke="#171717" stroke-width="3">${rings}</g>
${content}`;
}

function svg(inner, size = 1024, viewBox = "0 0 1024 1024") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${viewBox}">${inner}</svg>`;
}

/** Full-bleed app icon (stores, desktop, favicons). */
function iconSvg(id) {
  return svg(frame(glyphs[id](palettes.color)));
}

/** Glyph alone on transparent, scaled around the centre (adaptive foreground, splash). */
function glyphSvg(id, scale = 1, palette = "color") {
  const t = `translate(512 512) scale(${scale}) translate(-512 -512)`;
  return svg(`<g transform="${t}">${glyphs[id](palettes[palette])}</g>`);
}

const apps = [
  { id: "live-voice-enhancer", name: "Live Voice Enhancer" },
  { id: "voice-to-midi-notes", name: "Voice to MIDI" },
  { id: "track-to-something", name: "Track to Something" },
  { id: "followed", name: "Followed" },
  { id: "beatmatched", name: "Beatmatched" },
  { id: "easy-45-to-33", name: "Easy 45 to 33" },
  { id: "digger-helper", name: "Digger Helper" },
  { id: "rekordjog-minilab", name: "RekordJog Minilab" },
  { id: "popuri", name: "Popuri" },
];

module.exports = { apps, glyphs, iconSvg, glyphSvg, svg, frame, palettes, RED, BG, WHITE };
