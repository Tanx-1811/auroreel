import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ALL_MATCHES, CSS_HOSTS } from '../../src/core/platforms';
import { expect, test } from './fixtures';

test('the store build asks only for the streaming sites', () => {
  const manifest = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../dist/manifest.json'), 'utf8'));
  // sidePanel, unlimitedStorage and activeTab show no install warning.
  expect(manifest.permissions).toEqual(['storage', 'unlimitedStorage', 'activeTab', 'scripting', 'sidePanel']);
  expect(manifest.side_panel).toEqual({ default_path: 'sidepanel/sidepanel.html' });
  expect(manifest.host_permissions).toEqual([...ALL_MATCHES, ...CSS_HOSTS]);
  expect(manifest.content_scripts[0].matches).toEqual(ALL_MATCHES);
  expect(manifest.optional_host_permissions).toEqual(['https://*/*', 'http://*/*']);
  expect(JSON.stringify(manifest)).not.toContain('127.0.0.1');
});

test('the content script carries only the strings it shows', () => {
  const js = readFileSync(resolve(import.meta.dirname, '../../dist/content.js'), 'utf8');
  expect(js).toContain('Cinema mode on');
  // Studio-only strings stay out of every language's table.
  expect(js).not.toContain('Check for updates');
  expect(js).not.toContain('Kiểm tra cập nhật');
  expect(js.length).toBeLessThan(400_000);
});

test('the store build starts and shows the studio', async ({ openExtensionPage }) => {
  const page = await openExtensionPage('options/options.html#/themes');
  await expect(page.locator('.theme-card').first()).toBeVisible();
});
