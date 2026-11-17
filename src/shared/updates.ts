/**
 * New versions. Chrome updates a store-installed extension by itself: it downloads the new version and installs it
 * once Auroreel is idle, or right away when Auroreel reloads ("Update now"). The service worker records both moments
 * under UPDATE_KEY; the popup, side panel and studio show them. A copy loaded from source ("Load unpacked") never
 * updates by itself — for it, "Check for updates" looks up the newest version tag on GitHub, only when asked.
 */
import { newerVersion } from '../core/version.ts';

export const UPDATE_KEY = 'rs:update';
export const REPO_URL = 'https://github.com/Tanx-1811/auroreel';
export const CHANGELOG_URL = `${REPO_URL}/blob/main/CHANGELOG.md`;
const TAGS_API = 'https://api.github.com/repos/Tanx-1811/auroreel/tags?per_page=30';

export interface UpdateState {
  /** A newer version Chrome has downloaded, waiting to install. */
  ready?: string;
  /** Set after an update until the user has seen what's new (or closed the note). */
  updated?: { from: string; to: string };
}

export type CheckResult =
  | { status: 'ready'; version: string }
  | { status: 'latest' }
  | { status: 'throttled' }
  | { status: 'source'; version: string; url: string }
  | { status: 'error' };

export function parseUpdateState(raw: unknown): UpdateState {
  const out: UpdateState = {};
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  const ver = (v: unknown) => (typeof v === 'string' && /^\d+(\.\d+){0,3}$/.test(v) ? v : undefined);
  const ready = ver(r.ready);
  if (ready) out.ready = ready;
  const u = r.updated as Record<string, unknown> | undefined;
  const from = ver(u?.from);
  const to = ver(u?.to);
  if (from && to) out.updated = { from, to };
  return out;
}

export async function readUpdate(): Promise<UpdateState> {
  const got = await chrome.storage.local.get(UPDATE_KEY);
  return parseUpdateState(got[UPDATE_KEY]);
}

export async function writeUpdate(fn: (u: UpdateState) => UpdateState): Promise<void> {
  const next = fn(await readUpdate());
  await chrome.storage.local.set({ [UPDATE_KEY]: next });
}

/** Installs a downloaded version now: Chrome restarts Auroreel (its pages close, open video pages keep playing). */
export function applyUpdate(): void {
  chrome.runtime.reload();
}

/** Whether this copy came from source ("Load unpacked") rather than the Chrome Web Store. */
export async function fromSource(): Promise<boolean> {
  try {
    return (await chrome.management.getSelf()).installType === 'development';
  } catch {
    return false;
  }
}

/** "Check for updates": asks Chrome (store copies) or GitHub's version tags (copies loaded from source). */
export async function checkForUpdate(): Promise<CheckResult> {
  const current = chrome.runtime.getManifest().version;
  if (await fromSource()) {
    try {
      const res = await fetch(TAGS_API, { credentials: 'omit', headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) return { status: 'error' };
      const tags = (await res.json()) as { name?: unknown }[];
      const versions = tags
        .map((t) => (typeof t.name === 'string' ? /^v(\d+\.\d+\.\d+)$/.exec(t.name)?.[1] : undefined))
        .filter((v): v is string => !!v);
      const newest = versions.reduce<string | null>((a, v) => (a === null || newerVersion(v, a) ? v : a), null);
      return newest && newerVersion(newest, current)
        ? { status: 'source', version: newest, url: `${REPO_URL}/tree/v${newest}` }
        : { status: 'latest' };
    } catch {
      return { status: 'error' };
    }
  }
  try {
    const { status, version } = await chrome.runtime.requestUpdateCheck();
    if (status === 'update_available' && version) {
      await writeUpdate((u) => ({ ...u, ready: version }));
      return { status: 'ready', version };
    }
    return status === 'throttled' ? { status: 'throttled' } : { status: 'latest' };
  } catch {
    return { status: 'error' };
  }
}
