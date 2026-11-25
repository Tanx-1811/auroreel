/** Regressions: the page must never be left dark or modified once its video is gone or the tools are off. */
import type { Page } from '@playwright/test';
import { expect, playVideo, test } from './fixtures';

const video = (page: Page) => page.locator('video');

test('cinema mode leaves by itself when its video goes away (no black page)', async ({ openSite }) => {
  const page = await openSite('tube.html', 'youtube');
  await playVideo(page);
  await page.locator('#title').click();
  await page.keyboard.press('Alt+KeyC');
  const overlay = page.locator('div[data-auroreel="cinema"]');
  await expect.poll(() => overlay.evaluate((el) => getComputedStyle(el).opacity)).toBe('0.88');
  // Watching for a while…
  await page.waitForTimeout(1000);
  // …then a single-page site leaves the watch page: the player is hidden (0×0), as YouTube does going home, and the
  // new page keeps changing while it loads (thumbnails, a feed) — the page never "settles".
  await page.evaluate(() => {
    setInterval(() => document.body.append(document.createElement('i')), 250);
    document.querySelector('video')!.style.display = 'none';
  });
  await expect(overlay).not.toBeAttached({ timeout: 3000 });
});

test('a video scrolled out of view keeps its A–B loop and filters', async ({ openSite, setSettings }) => {
  await setSettings({ player: { filtersOn: true, filters: { grayscale: 100 } } });
  const page = await openSite('tube.html', 'youtube');
  await playVideo(page);
  await page.locator('#title').click();
  await page.keyboard.press('BracketLeft');
  await page.evaluate(() => {
    document.body.style.minHeight = '4000px';
    scrollTo(0, 3000);
    // Comments loading below: the page changes.
    document.body.append(document.createElement('div'));
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => scrollTo(0, 0));
  expect(await video(page).evaluate((v) => v.style.filter)).toContain('grayscale');
  // The loop start is still set: ] now sets the end and loops.
  await page.waitForTimeout(400);
  await page.keyboard.press('BracketRight');
  await expect(page.locator('auroreel-ui').locator('.toast')).toContainText('–');
});

test('mirror and zoom stay inside the player and go away with the tools', async ({ openSite, setSettings }) => {
  const page = await openSite('tube.html', 'youtube');
  await playVideo(page);
  await page.locator('#title').click();
  const before = (await video(page).boundingBox())!;
  await page.keyboard.press('Alt+KeyM');
  expect(await video(page).evaluate((v) => v.style.transform)).toBe('scale(-1, 1)');
  await page.keyboard.press('Alt+KeyZ');
  await page.keyboard.press('Alt+KeyZ');
  expect(await video(page).evaluate((v) => v.style.transform)).toBe('scale(-1.25, 1.25)');
  expect(await video(page).evaluate((v) => v.style.clipPath)).toBe('inset(10%)');
  // Cropped back to its own box: just inside it is the video, just outside (where the zoom would spill) is not.
  const at = (x: number, y: number) =>
    page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName, [x, y] as const);
  const midY = before.y + before.height / 2;
  expect(await at(before.x + 4, midY)).toBe('VIDEO');
  if (before.x > 8) expect(await at(before.x - 4, midY)).not.toBe('VIDEO');
  await setSettings({ sites: { youtube: { player: false } } });
  await expect.poll(() => video(page).evaluate((v) => v.style.transform)).toBe('');
  expect(await video(page).evaluate((v) => v.style.clipPath)).toBe('');
});

test('backdrop effects draw behind the page only with a backdrop theme', async ({ openSite, setSettings }) => {
  await setSettings({ themeId: 'aurora', effects: { kind: 'snow', amount: 60, speed: 100 } });
  const page = await openSite('tube.html', 'youtube');
  const fx = page.locator('canvas[data-auroreel="fx"]');
  await expect(fx).toBeAttached();
  expect(await fx.evaluate((c) => getComputedStyle(c).zIndex)).toBe('-1');
  expect(await fx.evaluate((c) => getComputedStyle(c).pointerEvents)).toBe('none');
  // Something is drawn.
  await expect
    .poll(() =>
      fx.evaluate((c: HTMLCanvasElement) => {
        const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
        return n;
      }),
    )
    .toBeGreaterThan(50);
  // A flat theme (no backdrop): the page is solid, so no effect at all.
  await setSettings({ themeId: 'paper' });
  await expect(fx).not.toBeAttached();
  await setSettings({ themeId: 'aurora', effects: { kind: 'none' } });
  await expect(fx).not.toBeAttached();
});
