/**
 * The catalogue of Popuri apps, shown in every app's credits.
 *
 * Bundled copy: `apps.json` in this package. At runtime apps call `loadPopuriApps()`, which
 * fetches the published copy (so a new app appears in every credits page without republishing
 * the others), keeps it for a day, and falls back to the bundled copy offline.
 */
import bundled from "../apps.json";
import { appIcons } from "./icons.generated";

export { appIcons };

export type PlatformKey = "web" | "desktop" | "mobile";

export interface PopuriApp {
  id: string;
  name: string;
  tagline: string;
  /** Platform → link (web URL, download page, store page), null when not published yet. */
  platforms: Partial<Record<PlatformKey, string | null>>;
  /** Icon URL; when absent the bundled 128 px icon of `id` is used (see appIconUrl). */
  icon?: string;
}

export interface PopuriCatalogue {
  version: number;
  publisher: { name: string; url: string };
  apps: PopuriApp[];
}

export const APPS_URL = "https://popuri.com/apps.json";
const CACHE_KEY = "popuri-kit:apps";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export const bundledCatalogue = bundled as PopuriCatalogue;

/** Minimal storage so the same loader works with localStorage and AsyncStorage. */
export interface KeyValueStore {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
}

function isCatalogue(value: unknown): value is PopuriCatalogue {
  const v = value as PopuriCatalogue;
  return !!v && typeof v.version === "number" && Array.isArray(v.apps) && v.apps.every((a) => a && typeof a.id === "string" && typeof a.name === "string");
}

export async function loadPopuriApps(options: { store?: KeyValueStore; url?: string; fetchImpl?: typeof fetch } = {}): Promise<PopuriCatalogue> {
  const { store, url = APPS_URL, fetchImpl = globalThis.fetch } = options;
  let cached: { at: number; data: PopuriCatalogue } | null = null;
  try {
    const raw = store ? await store.getItem(CACHE_KEY) : null;
    if (raw) cached = JSON.parse(raw);
  } catch {
    cached = null;
  }
  if (cached && isCatalogue(cached.data) && Date.now() - cached.at < MAX_AGE_MS) return cached.data;
  try {
    if (!fetchImpl) throw new Error("no fetch");
    const res = await fetchImpl(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(String(res.status));
    const data: unknown = await res.json();
    if (!isCatalogue(data)) throw new Error("bad catalogue");
    await store?.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
    return data;
  } catch {
    return cached && isCatalogue(cached.data) ? cached.data : bundledCatalogue;
  }
}

/** The other Popuri apps, current one excluded, in catalogue order. */
export function otherApps(catalogue: PopuriCatalogue, currentAppId: string): PopuriApp[] {
  return catalogue.apps.filter((a) => a.id !== currentAppId);
}

export const PLATFORM_LABELS: Record<PlatformKey, string> = { web: "Web", desktop: "Desktop", mobile: "Mobile" };

/** Icon of an app: its catalogue `icon` URL, else the bundled one (data URI), else undefined. */
export function appIconUrl(app: Pick<PopuriApp, "id" | "icon">): string | undefined {
  return app.icon ?? appIcons[app.id];
}
