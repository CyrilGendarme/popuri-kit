# Popuri CI: every push to main ships every app

Each app repository has one workflow, `.github/workflows/deploy.yml`, that calls the shared
workflows of this repository:

| Shared workflow | What it does on each push to `main` | Skipped (with a notice) until |
|---|---|---|
| `.github/workflows/web.yml` | builds the web app, rsyncs it to the VPS: `https://<app-id>.popuri.fm/` | `WEB_DEPLOY_SSH_KEY` is set |
| `.github/workflows/desktop.yml` | Windows, macOS, Linux installers (electron-builder) as a GitHub Release `desktop-v<x.y.run>` | never skipped (built-in token); signing per secret |
| same, Windows leg | MSIX submitted to the Microsoft Store | all `MSSTORE_*` secrets are set |
| `.github/workflows/mobile.yml` | `eas build --local` on GitHub runners, then `eas submit` | `EXPO_TOKEN` + `extra.eas.projectId` (Android), plus `ASC_*` (iOS) |

A target without its secrets is still built, so every push checks it compiles. The app is checked
out in `app/` and this kit next to it in `popuri-kit/`, the same layout as on the laptop.
For EAS, `ci/vendor-kit.mjs` copies the kit into the app (EAS packs only the app's repository);
that copy is committed on the runner only, never pushed.

Versions: desktop = `<major>.<minor>` of `apps/desktop/package.json` + run number. Mobile build
numbers are kept by EAS (`appVersionSource: remote`, `autoIncrement`); bump `version` in
`app.json` yourself for a new store version.

## Which app ships where

| Repository | Web | Desktop | Mobile | Notes |
|---|---|---|---|---|
| live-voice-enhancer | `live-voice-enhancer.popuri.fm` | Win, Mac, Linux | Android, iOS | |
| voice-to-midi-notes | `voice-to-midi.popuri.fm` | Win, Mac, Linux | | |
| track-to-something | `track-to-something.popuri.fm` | Win, Mac, Linux | Android, iOS | |
| Followed | `followed.popuri.fm`, Docker stack on the VPS (`server` job) | Win, Mac, Linux | Android, iOS | private repo: macOS minutes count 10x |
| beatmatched | `beatmatched.popuri.fm` | Win, Mac, Linux | Android, iOS | repo to create |
| easy-45-to-33 | `easy-45-to-33.popuri.fm` | Win, Mac, Linux | | repo to create; rename branch `master` to `main` |
| RekordJog_Minilab (`DJControl-Inpulse-200-Mk2-to-Rekordbox`) | | Windows only | | its web UI needs the desktop MIDI engine |
| digger-helper | | | Android, iOS | backend not deployed (no production compose yet) |

audio-analysis-data-to-moshpro-effects has no pipeline: it is the Python companion of Track to
Something.

## Checklist

### 1. Once, before anything runs

- [ ] Create `github.com/CyrilGendarme/popuri-kit` (public is simplest) and push this repository.
      If it stays private: add `POPURI_KIT_TOKEN` (fine-grained token, read-only Contents on
      popuri-kit) to every app repo, and in popuri-kit Settings > Actions > General > Access,
      allow repositories of your account.
- [ ] Create the `beatmatched` and `easy-45-to-33` repositories and push them.
- [ ] Merge `feat/multiplatform` (or `feat/desktop`) into `main` in each app: the workflow only
      runs on `main`. To try it before, Actions > Deploy > Run workflow on the branch.
- [x] Store ids, which can never change once published: `fm.popuri.<app>` everywhere (bundle
      id, Android package, Electron appId), e.g. `fm.popuri.beatmatched`.

Secrets are per repository (a personal account has no shared secrets): put one file per secret in
a folder outside every repo and run `ci/set-secrets.ps1 -Folder <that folder>`.

### 2. Web apps (VPS)

- [ ] `ssh-keygen -t ed25519 -N "" -C popuri-apps-ci -f popuri-apps-ci`
- [ ] DNS of popuri.fm: `A` records to the VPS (45.133.178.147) for `live-voice-enhancer`,
      `voice-to-midi`, `track-to-something`, `beatmatched`, `easy-45-to-33` and `followed`
      (or one wildcard `*.popuri.fm`).
- [ ] On the VPS: `sudo bash setup-web-apps.sh "<contents of popuri-apps-ci.pub>"` (from
      `ci/server/`): user, folders, nginx site for the subdomains, certificates (certbot).
- [ ] Secret `WEB_DEPLOY_SSH_KEY` = contents of `popuri-apps-ci` in LVE, voice-to-midi-notes,
      track-to-something, beatmatched, easy-45-to-33.

### 3. Followed server

- [ ] On the VPS: user `followed` in the `docker` group; clone Followed into `/srv/followed` and
      popuri-kit into `/srv/popuri-kit`; add `backend/.env.prod`, `infra/certs/.env`, `.env`
      (`REDIS_PASSWORD`, `SERVER_NAME=followed.popuri.fm`, and `PROXY_HTTP_PUBLISH` /
      `PROXY_HTTPS_PUBLISH` on free local ports, since nginx holds 80/443), then an nginx server
      for `followed.popuri.fm` (certbot) that proxies to the Followed proxy's HTTPS port.
- [ ] Key pair; in `~followed/.ssh/authorized_keys`:
      `command="/srv/followed/scripts/deploy-vps.sh",restrict ssh-ed25519 AAAA... followed-ci`
- [ ] Secret `FOLLOWED_DEPLOY_KEY` (private key) in Followed.

### 4. Desktop

GitHub Releases work with no setup. Unsigned installers trigger SmartScreen (Windows) and
Gatekeeper (macOS) warnings; to sign:

- [ ] Windows: code-signing certificate (.pfx) -> `WIN_CSC_LINK` (base64 of the .pfx),
      `WIN_CSC_KEY_PASSWORD`.
- [ ] macOS: Apple Developer Program; "Developer ID Application" certificate (.p12) ->
      `MAC_CSC_LINK` (base64), `MAC_CSC_KEY_PASSWORD`; notarization -> `APPLE_ID`,
      `APPLE_APP_SPECIFIC_PASSWORD` (appleid.apple.com), `APPLE_TEAM_ID`.

Microsoft Store (per app):

- [ ] Partner Center developer account; reserve the app name.
- [ ] Product identity page -> `MSSTORE_PRODUCT_ID`, `MSSTORE_IDENTITY_NAME` (Package/Identity/Name),
      `MSSTORE_PUBLISHER` (`CN=...`), `MSSTORE_PUBLISHER_DISPLAY_NAME`.
- [ ] Account: tenant and seller ids, and an Entra ID app added in Partner Center > User
      management > Entra applications (Manager) -> `MSSTORE_TENANT_ID`, `MSSTORE_SELLER_ID`,
      `MSSTORE_CLIENT_ID`, `MSSTORE_CLIENT_SECRET`.
- [ ] First submission by hand (listing, screenshots, age rating), with a package built in
      `apps/desktop`: `npx electron-builder --win appx -c.appx.identityName=... -c.appx.publisher="CN=..." -c.appx.publisherDisplayName=...`
      CI then submits each new version.

Mac App Store: not wired. It needs the App Sandbox and per-app entitlements (microphone, MIDI,
no PowerShell helper), to be done app by app.

### 5. Mobile

- [ ] Expo account; in each mobile folder `npx eas-cli init` (writes `extra.eas.projectId` into
      `app.json`: commit it), and `npx eas-cli credentials -p android` once (upload keystore kept by EAS).
- [ ] `EXPO_TOKEN` (expo.dev > Account settings > Access tokens) in LVE, track-to-something,
      Followed, beatmatched, digger-helper.

Google Play (Android):

- [ ] Play Console account; create each app with its package name; upload the first `.aab` by
      hand (download it from the workflow run, artifact `mobile-android`).
- [ ] Google Cloud service account with a JSON key, invited in Play Console > Users and
      permissions with release rights -> `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`.
- [ ] CI uploads to the **internal** track as a **draft** (`submit.production.android` in
      `eas.json`). Once the app is reviewed, set `releaseStatus` to `completed`; new personal
      accounts must also run a closed test (12 testers, 14 days) before production.

App Store (iOS):

- [ ] Apple Developer Program; an App Store Connect app per bundle id -> `ASC_APP_ID` (its
      "Apple ID" number, per app).
- [ ] App Store Connect API key (Users and Access > Integrations, App Manager) ->
      `ASC_API_KEY_P8` (file contents), `ASC_KEY_ID`, `ASC_ISSUER_ID`.
- [ ] `npx eas-cli credentials -p ios` once per app (distribution certificate and profile kept by EAS).
- [ ] CI uploads to TestFlight; sending a version for review stays a click in App Store Connect.

## Files

- `.github/actions/checkout-with-kit/action.yml`: app + kit checkout, Node, kit dependencies
- `.github/workflows/{web,desktop,mobile}.yml`: the shared workflows
- `ci/vendor-kit.mjs`: kit copy for EAS builds
- `ci/server/setup-web-apps.sh`: VPS user, rrsync-restricted key, nginx block
- `ci/set-secrets.ps1`: copies secret files to the repositories with `gh`
