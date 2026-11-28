import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve('src/prototype/brand');
const read = (name: string) => readFileSync(resolve(root, name), 'utf8');
const parse = (name: string) =>
  new DOMParser().parseFromString(read(name), 'image/svg+xml');
const variants = [
  'symbol-colour.svg',
  'symbol-monochrome.svg',
  'symbol-reversed.svg',
];
function luminance(hex: string) {
  const channels = hex
    .slice(1)
    .match(/../g)!
    .map((value) => parseInt(value, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

describe('Connected Perspectives delivery assets', () => {
  it('ships self-contained vector geometry with no embedded raster, font, script or external reference', () => {
    for (const name of [...variants, 'favicon.svg']) {
      const doc = parse(name);
      expect(doc.querySelector('parsererror')).toBeNull();
      expect(doc.documentElement.localName).toBe('svg');
      expect(doc.querySelectorAll('path')).toHaveLength(3);
      expect(
        [...doc.querySelectorAll('*')].every((el) =>
          ['svg', 'title', 'path', 'style'].includes(el.localName),
        ),
      ).toBe(true);
      expect(read(name)).not.toMatch(
        /(?:href\s*=|onload\s*=|@import|url\(|data:|<image|<text|<script|<filter|<linearGradient)/i,
      );
      expect(
        [...doc.querySelectorAll('path')].every((el) =>
          el.getAttribute('d')?.endsWith('Z'),
        ),
      ).toBe(true);
      expect(Buffer.byteLength(read(name))).toBeLessThan(4096);
    }
  });
  it('preserves the same interlocking geometry across full-size variants and simplifies the favicon separately', () => {
    const geometry = variants.map((name) =>
      [...parse(name).querySelectorAll('path')].map((p) => p.getAttribute('d')),
    );
    expect(geometry[1]).toEqual(geometry[0]);
    expect(geometry[2]).toEqual(geometry[0]);
    expect(parse('favicon.svg').documentElement.getAttribute('viewBox')).toBe(
      '0 0 32 32',
    );
    expect(
      variants.every(
        (name) =>
          parse(name).documentElement.getAttribute('viewBox') === '0 0 352 352',
      ),
    ).toBe(true);
    expect(parse('favicon.svg').querySelector('style')?.textContent).toContain(
      'prefers-color-scheme: dark',
    );
  });
  it('keeps each ink legible against its documented light or reversed dark surfaces', () => {
    for (const name of variants) {
      const backgrounds =
        name === 'symbol-reversed.svg'
          ? ['#17201d', '#202c27']
          : ['#faf9f6', '#ffffff'];
      for (const path of parse(name).querySelectorAll('path')) {
        const ink = luminance(path.getAttribute('fill')!);
        for (const background of backgrounds) {
          const surface = luminance(background);
          expect(
            (Math.max(ink, surface) + 0.05) / (Math.min(ink, surface) + 0.05),
          ).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
});
