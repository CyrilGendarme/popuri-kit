// Renders every Popuri app icon and logo from designs.cjs into ../../brand/<id>/.
// Runs inside Electron (Chromium draws the SVGs):
//
//   <electron.exe> scripts/brand/render.cjs
//
// Per app: icon.svg, icon-<size>.png, icon.ico, adaptive-foreground.png, monochrome.png,
// splash.png, logo.svg, logo.png. Also src/icons.generated.ts (128 px data URIs for the credits
// pages) and python/popuri_kit/icons/<id>.png.

const { app, BrowserWindow } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { apps, iconSvg, glyphSvg } = require("./designs.cjs");

const KIT = path.resolve(__dirname, "..", "..");
const OUT = path.join(KIT, "brand");
const SIZES = [1024, 512, 256, 192, 180, 128, 64, 48, 32, 24, 16];
const ICO_SIZES = [256, 128, 64, 48, 32, 24, 16];
// Android adaptive icons crop to a 66/108 circle: keep the glyph inside it.
const ADAPTIVE_SCALE = 0.74;

const font = (f) => fs.readFileSync(path.join(KIT, "fonts", f)).toString("base64");
const STAATLICHES = font("Staatliches-Regular.ttf");
const DMSANS_BOLD = font("DMSans-Bold.ttf");

function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, buf }, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, o);
    head.writeUInt8(size >= 256 ? 0 : size, o + 1);
    head.writeUInt16LE(1, o + 4);
    head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(buf.length, o + 8);
    head.writeUInt32LE(offset, o + 12);
    offset += buf.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.buf)]);
}

const PAGE = `
window.loadImg = (svg) => new Promise((ok, ko) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = ko;
  i.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
});
window.raster = async (svg, w, h, mono) => {
  const img = await loadImg(svg);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, w, h);
  if (mono) {
    const d = g.getImageData(0, 0, w, h);
    for (let p = 0; p < d.data.length; p += 4) {
      const lum = (d.data[p] + d.data[p + 1] + d.data[p + 2]) / 3;
      d.data[p + 3] = Math.round((d.data[p + 3] * lum) / 255);
      d.data[p] = d.data[p + 1] = d.data[p + 2] = 255;
    }
    g.putImageData(d, 0, 0);
  }
  return c.toDataURL("image/png");
};
window.fontsReady = (async () => {
  const s = new FontFace("Staatliches", "url(data:font/ttf;base64,${STAATLICHES})");
  const d = new FontFace("DM Sans", "url(data:font/ttf;base64,${DMSANS_BOLD})", { weight: "700" });
  document.fonts.add(await s.load());
  document.fonts.add(await d.load());
})();
// Horizontal logo: icon, name, "by Popuri". Returns { png, width }.
window.logo = async (iconSvg, name, H) => {
  await fontsReady;
  const icon = await loadImg(iconSvg);
  const k = H / 400;
  const c = document.createElement("canvas");
  const g0 = c.getContext("2d");
  g0.font = (168 * k) + "px Staatliches"; g0.letterSpacing = (16.8 * k) + "px";
  const nameW = g0.measureText(name.toUpperCase()).width;
  g0.font = "700 " + (38 * k) + "px 'DM Sans'"; g0.letterSpacing = (9.5 * k) + "px";
  const byW = g0.measureText("BY POPURI").width;
  const W = Math.ceil(400 * k + 64 * k + Math.max(nameW, byW));
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.drawImage(icon, 0, 0, 400 * k, 400 * k);
  g.fillStyle = "#FFFFFF";
  g.font = (168 * k) + "px Staatliches"; g.letterSpacing = (16.8 * k) + "px";
  g.fillText(name.toUpperCase(), 464 * k, 238 * k);
  g.fillStyle = "#C4142F";
  g.fillRect(468 * k, 270 * k, 72 * k, 10 * k);
  g.fillStyle = "#9A9A9A";
  g.font = "700 " + (38 * k) + "px 'DM Sans'"; g.letterSpacing = (9.5 * k) + "px";
  g.fillText("BY POPURI", 464 * k, 340 * k);
  return { png: c.toDataURL("image/png"), width: W / k };
};
"ready";
`;

function logoSvg(id, name, width) {
  const icon = iconSvg(id).replace('width="1024" height="1024"', 'x="0" y="0" width="400" height="400"');
  const esc = name.toUpperCase().replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const w = Math.ceil(width);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="400" viewBox="0 0 ${w} 400">
<defs><style>@font-face{font-family:"Popuri Staatliches";src:url(data:font/ttf;base64,${STAATLICHES})}
@font-face{font-family:"Popuri DM Sans";font-weight:700;src:url(data:font/ttf;base64,${DMSANS_BOLD})}</style></defs>
${icon}
<text x="464" y="238" fill="#FFFFFF" font-family="'Popuri Staatliches', Staatliches, sans-serif" font-size="168" letter-spacing="16.8">${esc}</text>
<rect x="468" y="270" width="72" height="10" fill="#C4142F"/>
<text x="464" y="340" fill="#9A9A9A" font-family="'Popuri DM Sans', 'DM Sans', sans-serif" font-weight="700" font-size="38" letter-spacing="9.5">BY POPURI</text>
</svg>`;
}

const b64 = (dataUrl) => Buffer.from(dataUrl.split(",")[1], "base64");

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await win.loadURL("data:text/html,<!doctype html><html><body></body></html>");
  await win.webContents.executeJavaScript(PAGE);
  const js = (fn, ...args) => win.webContents.executeJavaScript(`${fn}(${args.map((a) => JSON.stringify(a)).join(",")})`);

  const credits = {};
  for (const { id, name } of apps) {
    const dir = path.join(OUT, id);
    fs.mkdirSync(dir, { recursive: true });
    const full = iconSvg(id);
    fs.writeFileSync(path.join(dir, "icon.svg"), full);
    const pngs = {};
    for (const s of SIZES) {
      pngs[s] = b64(await js("raster", full, s, s, false));
      fs.writeFileSync(path.join(dir, `icon-${s}.png`), pngs[s]);
    }
    fs.writeFileSync(path.join(dir, "icon.ico"), ico(ICO_SIZES.map((size) => ({ size, buf: pngs[size] }))));
    fs.writeFileSync(path.join(dir, "adaptive-foreground.png"), b64(await js("raster", glyphSvg(id, ADAPTIVE_SCALE), 1024, 1024, false)));
    fs.writeFileSync(path.join(dir, "monochrome.png"), b64(await js("raster", glyphSvg(id, ADAPTIVE_SCALE, "mono"), 1024, 1024, true)));
    fs.writeFileSync(path.join(dir, "splash.png"), b64(await js("raster", glyphSvg(id, 1), 1024, 1024, false)));
    const logo = await js("logo", full, name, 400);
    fs.writeFileSync(path.join(dir, "logo.png"), b64(logo.png));
    fs.writeFileSync(path.join(dir, "logo.svg"), logoSvg(id, name, logo.width));
    credits[id] = `data:image/png;base64,${pngs[128].toString("base64")}`;
    const pyDir = path.join(KIT, "python", "popuri_kit", "icons");
    fs.mkdirSync(pyDir, { recursive: true });
    fs.writeFileSync(path.join(pyDir, `${id}.png`), pngs[128]);
    console.log("rendered", id);
  }

  const ts = `// Generated by scripts/brand/render.cjs: do not edit. 128 px PNG app icons as data URIs.
export const appIcons: Record<string, string> = ${JSON.stringify(credits, null, 2)};
`;
  fs.writeFileSync(path.join(KIT, "src", "icons.generated.ts"), ts);
  app.quit();
}).catch((e) => {
  console.error(e);
  app.exit(1);
});
