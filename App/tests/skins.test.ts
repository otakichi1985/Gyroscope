import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SKIN_ID, SKINS, getSkin, getSkinForcedMode, resolveSkinId } from "../src/lib/skins.ts";

function lum(tuple: string): number {
  const [r, g, b] = tuple.split(/\s+/).map(Number);
  const lin = (c: number) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: string, b: string): number {
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test("default skin is neutral and removed skins are absent", () => {
  assert.equal(DEFAULT_SKIN_ID, "neutral");
  assert.equal(SKINS[0].id, "neutral");
  const ids = new Set(SKINS.map((s) => s.id));
  for (const removed of ["mono", "solarized", "contrast", "contrast-purple", "contrast-green"]) {
    assert.equal(ids.has(removed), false, `${removed} should be removed`);
  }
});

test("Portal engineer themes, curated pair, and Solarized Next are registered", () => {
  const ids = new Set(SKINS.map((s) => s.id));
  for (const expected of [
    "neutral",
    "one-dark",
    "catppuccin",
    "catppuccin-frappe",
    "tokyo-night",
    "nord",
    "gruvbox",
    "rose-pine",
    "kanagawa",
    "github",
    "dracula",
    "solarized-next",
    "deep-slate-teal",
    "carbon-amber",
  ]) {
    assert.equal(ids.has(expected), true, `${expected} should exist`);
  }
});

test("legacy skin IDs migrate safely", () => {
  assert.equal(resolveSkinId("mono"), "neutral");
  assert.equal(resolveSkinId("solarized"), "solarized-next");
  assert.equal(resolveSkinId("contrast"), "neutral");
  assert.equal(resolveSkinId("contrast-purple"), "neutral");
  assert.equal(resolveSkinId("contrast-green"), "neutral");
  assert.equal(resolveSkinId("does-not-exist"), "neutral");
  assert.equal(getSkin("solarized").id, "solarized-next");
});

test("forced mode metadata matches dark-only and light-only skins", () => {
  assert.equal(getSkinForcedMode(getSkin("catppuccin-frappe")), "dark");
  assert.equal(getSkinForcedMode(getSkin("dracula")), "dark");
  assert.equal(getSkinForcedMode(getSkin("terminal")), "dark");
  assert.equal(getSkinForcedMode(getSkin("link-amber")), "light");
  assert.equal(getSkinForcedMode(getSkin("ordinary")), "light");
  assert.equal(getSkinForcedMode(getSkin("neutral")), null);
  assert.equal(getSkinForcedMode(getSkin("solarized-next")), null);
});

test("every skin maintains WCAG 4.5:1 contrast for accents and text", () => {
  for (const skin of SKINS) {
    const mode = getSkinForcedMode(skin);
    if (mode !== "dark") {
      assert.ok(contrast(skin.light, skin.accentLight) >= 4.5, `${skin.id} light accent contrast too low`);
    }
    if (mode !== "light") {
      assert.ok(contrast(skin.dark, skin.accentDark) >= 4.5, `${skin.id} dark accent contrast too low`);
      const darkText = skin.textDark ?? "245 245 245";
      assert.ok(contrast(skin.dark, darkText) >= 4.5, `${skin.id} dark text contrast too low`);
    }
  }
});
