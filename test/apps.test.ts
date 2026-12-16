import { describe, expect, it } from "vitest";
import { bundledCatalogue, loadPopuriApps, otherApps } from "../src/apps";

const memoryStore = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe("apps catalogue", () => {
  it("bundled catalogue has unique ids", () => {
    const ids = bundledCatalogue.apps.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("otherApps leaves the current app out", () => {
    const others = otherApps(bundledCatalogue, "beatmatched");
    expect(others.some((a) => a.id === "beatmatched")).toBe(false);
    expect(others).toHaveLength(bundledCatalogue.apps.length - 1);
  });

  it("falls back to the bundled copy when offline", async () => {
    const fetchImpl = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect(await loadPopuriApps({ fetchImpl })).toBe(bundledCatalogue);
  });

  it("uses and caches a valid remote catalogue, rejects a broken one", async () => {
    const remote = { ...bundledCatalogue, apps: [...bundledCatalogue.apps, { id: "new-app", name: "New", tagline: "", platforms: {} }] };
    const store = memoryStore();
    const ok = (async () => new Response(JSON.stringify(remote))) as unknown as typeof fetch;
    expect((await loadPopuriApps({ fetchImpl: ok, store })).apps).toHaveLength(remote.apps.length);
    // fresh cache: no fetch needed
    const fail = (async () => {
      throw new Error("not called");
    }) as unknown as typeof fetch;
    expect((await loadPopuriApps({ fetchImpl: fail, store })).apps).toHaveLength(remote.apps.length);

    const broken = (async () => new Response(JSON.stringify({ nope: 1 }))) as unknown as typeof fetch;
    expect(await loadPopuriApps({ fetchImpl: broken })).toBe(bundledCatalogue);
  });
});

describe("app icons", () => {
  it("bundles a PNG icon for every catalogue app", async () => {
    const { appIconUrl, bundledCatalogue } = await import("../src/apps");
    for (const app of bundledCatalogue.apps) expect(appIconUrl(app)).toMatch(/^data:image\/png;base64,/);
    expect(appIconUrl({ id: "followed", icon: "https://x/y.png" })).toBe("https://x/y.png");
  });
});
