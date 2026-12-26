import { test } from "node:test";
import assert from "node:assert/strict";
import { color } from "../src/ui/theme";

function luminance(hex: string) {
  const rgb = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const linear = rgb.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

function contrast(a: string, b: string) {
  const values = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (values[1] + 0.05) / (values[0] + 0.05);
}

test("Soft Coral semantic text combinations meet WCAG AA", () => {
  for (const [foreground, background] of [
    [color.text, color.bg],
    [color.text, color.panel],
    [color.text, color.elevated],
    [color.secondary, color.panel],
    [color.subdued, color.panel],
    [color.primary, color.selected],
    [color.primary, color.panel],
    [color.onPrimary, color.primary],
    [color.onPrimary, color.primaryPressed],
    [color.onPrimary, color.primaryHover],
    [color.success, color.panel],
    [color.warning, color.panel],
  ]) {
    assert.ok(contrast(foreground, background) >= 4.5, `${foreground} on ${background}`);
  }
});
