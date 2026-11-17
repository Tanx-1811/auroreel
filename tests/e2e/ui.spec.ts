import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

const PAGES = [
  'home',
  'themes',
  'editor',
  'sites',
  'player',
  'decor',
  'schedule',
  'shortcuts',
  'backup',
  'about',
  'welcome',
];

test('popup lists the themes and switches the global theme', async ({
  openExtensionPage,
  getSettings,
  setSettings,
}) => {
  await setSettings({ language: 'en' });
  const page = await openExtensionPage('popup/popup.html');
  await expect(page.getByText('Open a video site to style it')).toBeVisible();
  await expect(page.locator('.theme-card')).toHaveCount(25);
  await page.getByRole('button', { name: 'Use the Aurora theme' }).click();
  await expect.poll(async () => (await getSettings()).themeId).toBe('aurora');
  await page.getByRole('tab', { name: 'Player' }).click();
  const intensity = page.getByRole('slider', { name: 'Strength' });
  await expect(intensity).toBeDisabled();
  await page.getByRole('switch', { name: 'Turn on ambient light' }).click();
  await expect
    .poll(async () => ((await getSettings()).player as { ambient: { enabled: boolean } }).ambient.enabled)
    .toBe(true);
  await expect(intensity).toBeEnabled();
});

test('shortcuts page names Chrome commands in the studio language, grouped', async ({
  openExtensionPage,
  setSettings,
}) => {
  await setSettings({ language: 'vi' });
  const page = await openExtensionPage('options/options.html#/shortcuts');
  await expect(page.getByText('Tốc độ và tua')).toBeVisible();
  await expect(page.getByText('Chủ đề tiếp theo')).toBeVisible();
  await expect(page.getByText('Next theme')).toHaveCount(0);
});

for (const path of PAGES) {
  test(`studio page "${path}" renders without errors or serious accessibility issues`, async ({
    openExtensionPage,
  }) => {
    const errors: string[] = [];
    const page = await openExtensionPage(`options/options.html#/${path}`);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.waitForTimeout(300);
    const results = await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze();
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('theme maker saves a new theme and puts it to use', async ({
  openExtensionPage,
  getSettings,
  setSettings,
  worker,
}) => {
  await setSettings({ language: 'en' });
  const page = await openExtensionPage('options/options.html#/editor');
  await page.getByRole('textbox', { name: 'Name' }).fill('Test Night');
  await page.getByRole('button', { name: 'Surprise me' }).click();
  await page.getByRole('radio', { name: 'Gradient' }).click();
  await page.getByRole('button', { name: 'Save & use' }).click();
  await expect(page.getByText('Theme saved and in use')).toBeVisible();
  const themes = await worker.evaluate(
    async () =>
      (await chrome.storage.local.get('rs:themes'))['rs:themes'] as {
        id: string;
        name: string;
        backdrop: { kind: string };
      }[],
  );
  expect(themes).toHaveLength(1);
  expect(themes[0]!.name).toBe('Test Night');
  expect(themes[0]!.backdrop.kind).toBe('gradient');
  expect((await getSettings()).themeId).toBe(themes[0]!.id);
  await page.goto(page.url().replace(/#.*/, '#/themes'));
  await page.getByRole('radio', { name: 'Mine' }).click();
  await expect(page.locator('.theme-card')).toHaveCount(1);
});

test('shortcut recorder stores a new key', async ({ openExtensionPage, getSettings, setSettings }) => {
  await setSettings({ language: 'en' });
  const page = await openExtensionPage('options/options.html#/shortcuts');
  await page.getByRole('button', { name: 'Change the shortcut for Cinema mode' }).click();
  await page.keyboard.press('Alt+KeyK');
  await expect.poll(async () => ((await getSettings()).shortcuts as Record<string, string>).cinema).toBe('Alt+KeyK');
});

test('backup exports a file', async ({ openExtensionPage, setSettings }) => {
  await setSettings({ language: 'en' });
  const page = await openExtensionPage('options/options.html#/backup');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/^auroreel-backup-\d{4}-\d{2}-\d{2}\.json$/);
});

test('popup finds themes by name and keeps favourites', async ({ openExtensionPage, getSettings, setSettings }) => {
  await setSettings({ language: 'vi' });
  const page = await openExtensionPage('popup/popup.html');
  await page.getByRole('searchbox').fill('cuc quang');
  await expect(page.locator('.theme-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Thêm Cực quang vào yêu thích' }).click();
  await expect.poll(async () => (await getSettings()).favorites).toEqual(['aurora']);
  await page.getByRole('searchbox').fill('');
  await page.getByRole('radio', { name: '♥' }).click();
  await expect(page.locator('.theme-card')).toHaveCount(1);
});

test('studio look can be forced light', async ({ openExtensionPage, setSettings }) => {
  await setSettings({ language: 'en' });
  const page = await openExtensionPage('options/options.html#/home');
  await page.getByRole('radio', { name: 'Light' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-ui', 'light');
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
    .toBe('rgb(246, 244, 251)');
});

test('every language: the studio, popup and side panel speak it', async ({ openExtensionPage, setSettings }) => {
  await setSettings({ language: 'ja' });
  const studio = await openExtensionPage('options/options.html#/about');
  await expect(studio.locator('html')).toHaveAttribute('lang', 'ja');
  // The picker lists each language in its own words.
  const picker = studio.getByRole('combobox').first();
  await expect(picker.locator('option')).toHaveCount(18);
  await expect(picker.locator('option[value="vi"]')).toHaveText('Tiếng Việt');
  await picker.selectOption('de');
  await expect(studio.locator('html')).toHaveAttribute('lang', 'de');
  const panel = await openExtensionPage('sidepanel/sidepanel.html');
  await expect(panel.locator('html')).toHaveAttribute('lang', 'de');
  await expect(panel.locator('html')).toHaveAttribute('data-surface', 'panel');
  await expect(panel.locator('.theme-card').first()).toBeVisible();
});

test('a waiting version shows "Update now"; after an update, what\'s new until seen', async ({
  openExtensionPage,
  setSettings,
  worker,
}) => {
  await setSettings({ language: 'en' });
  await worker.evaluate(() => chrome.storage.local.set({ 'rs:update': { ready: '9.9.9' } }));
  const popup = await openExtensionPage('popup/popup.html');
  await expect(popup.getByText('Version 9.9.9 is ready')).toBeVisible();
  await expect(popup.getByRole('button', { name: 'Update now' })).toBeVisible();
  await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('↑');

  await worker.evaluate(() => chrome.storage.local.set({ 'rs:update': { updated: { from: '1.0.0', to: '1.1.0' } } }));
  await expect(popup.getByText('Updated to version 1.1.0')).toBeVisible();
  await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('•');
  // Turning the notices off hides the note and the badge.
  await setSettings({ updateNotices: false });
  await expect(popup.getByText('Updated to version 1.1.0')).toHaveCount(0);
  await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('');
  await setSettings({ updateNotices: true });

  // Reading the About page counts as seen.
  const studio = await openExtensionPage('options/options.html#/about');
  await expect(studio.getByRole('heading', { name: 'What’s new in 1.1.0' })).toBeVisible();
  await expect(studio.getByText('Auroreel now speaks 17 languages', { exact: false })).toBeVisible();
  await expect
    .poll(() => worker.evaluate(async () => (await chrome.storage.local.get('rs:update'))['rs:update']))
    .toEqual({});
  await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('');
});

test('the toolbar icon can open the side panel instead of the popup', async ({ setSettings, worker }) => {
  await setSettings({ panelOnClick: true });
  await expect.poll(() => worker.evaluate(() => chrome.action.getPopup({}))).toBe('');
  await setSettings({ panelOnClick: false });
  await expect.poll(() => worker.evaluate(() => chrome.action.getPopup({}))).toMatch(/popup\/popup\.html$/);
});
