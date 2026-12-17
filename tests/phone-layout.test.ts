import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("the page uses the dynamic viewport and safe areas", () => {
  assert.match(html, /viewport-fit=cover/);
  assert.match(css, /100dvh/);
  assert.match(css, /safe-area-inset-top/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /safe-area-inset-left/);
  assert.match(css, /safe-area-inset-right/);
});

test("text fields stay at least 16px so a phone does not zoom them", () => {
  assert.match(css, /font-size:\s*max\(16px,\s*1\.125rem\)/);
});

test("play surfaces block scroll and pinch gestures", () => {
  assert.match(css, /\.race-stage[\s\S]*touch-action:\s*none/);
  assert.match(css, /\.claw-glass[\s\S]*touch-action:\s*none/);
  assert.match(css, /html\.play-lock/);
  assert.match(css, /touch-action:\s*manipulation/);
});

test("small screens keep tap targets and on-screen keys large enough", () => {
  assert.match(css, /@media \(max-width:\s*932px\)/);
  assert.match(css, /\.kq-cap\s*\{[^}]*min-width:\s*44px/);
  assert.match(css, /input\[type="checkbox"\]\s*\{\s*width:\s*44px;\s*height:\s*44px/);
});
