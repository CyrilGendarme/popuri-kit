# popuri-kit

Shared look of every Popuri app: design tokens, fonts, the app catalogue (`apps.json`), the
Credits page ("More from Popuri") and the launch screen, for web, desktop (Electron), mobile
(React Native / Expo) and the PyQt6 apps.

## Add it to an app

As a git submodule next to the app's workspaces, then as a workspace dependency:

```bash
git submodule add <popuri-kit repo> libs/popuri-kit
```

```json
// apps/web/package.json (same in apps/mobile, apps/desktop)
"dependencies": { "@popuri/kit": "file:../../libs/popuri-kit" }
```

The package ships TypeScript sources: Vite and Metro compile them. For Metro, add the
folder to `watchFolders` in `metro.config.js`.

## Web and desktop (React + Mantine 8)

```tsx
import "@popuri/kit/web/fonts.css";
import { MantineProvider } from "@mantine/core";
import { mantineTheme, cssVariablesResolver, PopuriSplash, PopuriCredits } from "@popuri/kit/web";

<MantineProvider theme={mantineTheme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="dark">
  <PopuriSplash appName="Beatmatched" ready={ready} />
  {/* route /credits */}
  <PopuriCredits currentAppId="beatmatched">{/* app-specific credits */}</PopuriCredits>
</MantineProvider>
```

Electron main process, splash window until the main window is ready:

```js
const { showSplash } = require("@popuri/kit/electron/splash");
const splash = showSplash({ appName: "Beatmatched" });
const win = new BrowserWindow({ show: false, backgroundColor: "#111111" });
win.once("ready-to-show", () => splash.handOver(win));
```

Pass `openLink={(url) => window.api.openExternal(url)}` to `PopuriCredits` in Electron.

## Mobile (Expo)

```tsx
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { nativeFontAssets, nativeTheme, PopuriSplash, PopuriCredits } from "@popuri/kit/native";

const [fontsLoaded] = useFonts(nativeFontAssets);
// app.json splash backgroundColor "#111111"; hide the native splash once PopuriSplash is mounted
<PopuriSplash appName="Beatmatched" ready={fontsLoaded && storeReady} />
<PopuriCredits currentAppId="beatmatched" store={AsyncStorage} />
```

## PyQt6 apps

```bash
pip install -e "libs/popuri-kit/python[qt]"
```

```python
from popuri_kit import CreditsDialog
CreditsDialog("voice-to-midi-notes", parent=window).exec()
```

## The catalogue

`apps.json` lists every app with a tagline and its platforms (a link, or `null` = "soon").
Apps load the published copy from `https://popuri.com/apps.json` (cached a day) and fall back
to the bundled one, so adding an app there shows it in every credits page without
republishing the others. Publish it by copying `apps.json` to `popuri-website-go/static/`.

## Checks

```bash
npm install && npm run typecheck && npm test
npm run check:tokens   # tokens.ts vs qt_ui_kit/theme.py
```
