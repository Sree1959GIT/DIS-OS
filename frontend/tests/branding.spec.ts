import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const headline = 'See the options. Choose with clarity.';
const support =
  'Bring evidence, risks and next steps into one clear decision workspace.';

for (const theme of ['light', 'dark'] as const) {
  test(`approved branding stays compact, accessible and linked Home in ${theme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto('/prototype.html#/home');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(headline);
    await expect(page.getByText(support, { exact: true })).toBeVisible();
    const homeLink = page.getByRole('link', {
      name: 'DIS-OS Home',
      exact: true,
    });
    await expect(homeLink).toHaveCount(1);
    await expect(homeLink.locator('img')).toHaveAttribute('alt', '');
    await expect(homeLink.locator('img')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    const inks = await homeLink.locator('img').evaluate(async (el) => {
      const text = await (await fetch((el as HTMLImageElement).src)).text();
      return [
        ...new DOMParser()
          .parseFromString(text, 'image/svg+xml')
          .querySelectorAll('path'),
      ].map((path) => path.getAttribute('fill'));
    });
    expect(inks).toEqual(
      theme === 'dark'
        ? ['#f4f0e6', '#f4f0e6', '#f4f0e6']
        : ['#9b762b', '#194f40', '#2b6651'],
    );
    await expect(page.getByRole('img')).toHaveCount(0);
    const favicon = page.locator('link[rel="icon"]');
    await expect(favicon).toHaveAttribute('type', 'image/svg+xml');
    const iconText = await favicon.evaluate(async (el) =>
      (await fetch((el as HTMLLinkElement).href)).text(),
    );
    expect(iconText).toContain('viewBox="0 0 32 32"');
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: width === 320 ? 844 : 1000 });
      await page.evaluate(() => scrollTo(0, 0));
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (width === 320) {
        const target = await page
          .getByRole('link', { name: 'Review evidence', exact: false })
          .boundingBox();
        expect(target).not.toBeNull();
        expect(target!.y + target!.height).toBeLessThanOrEqual(844);
      }
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({
        path: test.info().outputPath(`home-${theme}-${width}.png`),
        fullPage: true,
      });
    }
    await page
      .getByRole('link', { name: 'Review evidence', exact: false })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Should Meridian expand its workshop, or test demand with a smaller pilot first?',
    );
    await expect(page.getByRole('main')).toBeFocused();
    // Traverse using keyboard modality; pointer/programmatic focus need not match :focus-visible.
    for (
      let step = 0;
      step < 20 &&
      !(await homeLink.evaluate((el) => el === document.activeElement));
      step++
    ) {
      await page.keyboard.press('Shift+Tab');
    }
    await expect(homeLink).toBeFocused();
    expect(
      await homeLink.evaluate((el) => getComputedStyle(el).outlineStyle),
    ).toBe('solid');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#\/home$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(headline);
    await page.goBack();
    await expect(page).toHaveURL(/#\/decisions\/meridian\/evidence$/);
  });

  test(`vector assets retain the D counter at small sizes on ${theme} surfaces`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto('/prototype.html#/home');
    const base = test.info().project.use.baseURL;
    const symbol =
      theme === 'dark' ? 'symbol-reversed.svg' : 'symbol-colour.svg';
    await page.setContent(
      `<html lang="en"><head><title>Brand asset inspection</title><style>body{margin:24px;background:${theme === 'dark' ? '#17201d' : '#faf9f6'};color:${theme === 'dark' ? '#e7eee8' : '#233b36'};font:16px 'Segoe UI',sans-serif}section{display:flex;gap:32px;align-items:end;flex-wrap:wrap}figure{margin:16px 0}img{display:block;margin-bottom:12px}h1{font:28px Georgia,serif}</style></head><body><main><h1>Connected Perspectives · ${theme}</h1><p>Favicon, header and Home inspection. Native sizes; no raster assets.</p><section>${[16, 24, 32, 36, 48, 96].map((size) => `<figure><img alt="" src="${base}/src/prototype/brand/${size <= 24 ? 'favicon.svg' : symbol}" width="${size}" height="${size}"><figcaption>${size}px</figcaption></figure>`).join('')}</section><h2>Full-size variants</h2><section>${['symbol-colour.svg', 'symbol-monochrome.svg', 'symbol-reversed.svg'].map((name) => `<figure style="background:${name === 'symbol-reversed.svg' ? '#17201d' : '#faf9f6'};color:${name === 'symbol-reversed.svg' ? '#e7eee8' : '#233b36'};padding:16px"><img alt="" src="${base}/src/prototype/brand/${name}" width="96" height="96"><figcaption>${name}</figcaption></figure>`).join('')}</section></main></body></html>`,
    );
    for (const img of await page.locator('img').all()) {
      await expect
        .poll(() =>
          img.evaluate(
            (el) =>
              (el as HTMLImageElement).complete &&
              (el as HTMLImageElement).naturalWidth > 0,
          ),
        )
        .toBe(true);
      const pixels = await img.evaluate((element) => {
        const image = element as HTMLImageElement;
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(image, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        return {
          ink: Array.from({ length: 256 }, (_, i) => data[i * 4 + 3]).filter(
            (alpha) => alpha > 128,
          ).length,
          counter: data[(8 * 16 + 8) * 4 + 3],
        };
      });
      expect(pixels.ink).toBeGreaterThan(80);
      expect(pixels.ink).toBeLessThan(220);
      expect(pixels.counter).toBeLessThan(50);
    }
    await page.screenshot({
      path: test.info().outputPath(`asset-sizes-${theme}.png`),
      fullPage: true,
    });
  });
}
