// File: /tests/header-theme-colors.test.ts
// The header accent colour follows the logo's blue and stays readable on the dark header.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'assets/css/main.css'), 'utf8');

const token = (name: string): [number, number, number] => {
  const match = css.match(new RegExp(`--${name}:\\s*(\\d+)\\s+(\\d+)%\\s+(\\d+)%`));
  assert.ok(match, `--${name} is defined as "H S% L%"`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
};

const luminance = ([h, s, l]: [number, number, number]) => {
  const sat = s / 100;
  const light = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const channel = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(channel(0)) + 0.7152 * lin(channel(8)) + 0.0722 * lin(channel(4));
};

const contrast = (a: [number, number, number], b: [number, number, number]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

test('the header accent family uses the logo blue hue, not the old cyan', () => {
  for (const name of ['header-primary', 'header-primary-hover', 'header-primary-soft', 'header-ring']) {
    assert.equal(token(name)[0], 217, `--${name} hue`);
  }
});

test('header accent text is readable on the header background and the foreground on the accent', () => {
  const background = token('header-bg');
  const accent = token('header-primary');
  assert.ok(contrast(accent, background) >= 4.5, 'menu hover text on the header');
  assert.ok(contrast(token('header-primary-foreground'), accent) >= 4.5, 'text on a header-primary badge');
});
