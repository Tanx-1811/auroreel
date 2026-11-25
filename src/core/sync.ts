/**
 * Chrome Sync of settings and custom themes (opt-in). chrome.storage.sync is
 * small (8 KB per item, 100 KB in all), so:
 * - settings travel without the per-device fields (all-sites permission,
 *   onboarding, the sync switch itself);
 * - each theme is its own item; themes with a picture backdrop stay on the
 *   device that has the picture;
 * - deletions travel as tombstones so a theme removed on one computer doesn't
 *   come back from another.
 */
import { parseSettings, type Settings } from './settings.ts';
import { parseTheme, type Theme } from './themes.ts';

export const SYNC_SETTINGS = 'rs:sync:settings';
export const SYNC_DELETED = 'rs:sync:deleted';
export const SYNC_THEME_PREFIX = 'rs:sync:theme:';
export const SYNC_ITEM_MAX = 8000;
export const SYNC_MAX_THEMES = 60;
const TOMBSTONE_DAYS = 120;

/** Fields that stay on each device (plus the knob picture, `progress.image`: too big for a sync item). */
type LocalOnly = 'anySite' | 'onboarded' | 'sync';

export interface SyncedSettings {
  from: string;
  at: number;
  settings: Omit<Settings, LocalOnly>;
}

export function toSynced(settings: Settings, from: string, at: number): SyncedSettings {
  const { anySite: _a, onboarded: _o, sync: _s, ...rest } = settings;
  return { from, at, settings: { ...rest, progress: { ...rest.progress, image: '' } } };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** `over` laid on `base`, object by object (arrays and plain values from `over` replace). */
function deepMerge(base: unknown, over: unknown): unknown {
  if (!isObj(base) || !isObj(over)) return over === undefined ? base : over;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = deepMerge(base[k], v);
  return out;
}

/**
 * Applies synced settings on this device, keeping its local-only fields. The incoming copy is laid over this
 * device's own settings: a computer on an older version sends only the fields it knows (no side panel switch,
 * no update notices…), and those must not fall back to their defaults here.
 */
export function applySynced(local: Settings, remote: unknown): Settings {
  if (!remote || typeof remote !== 'object') return local;
  const incoming = (remote as Partial<SyncedSettings>).settings;
  if (!isObj(incoming)) return local;
  const merged = deepMerge(toSynced(local, '', 0).settings, incoming) as Record<string, unknown>;
  return parseSettings({
    ...merged,
    // The knob picture never travels.
    progress: { ...(isObj(merged.progress) ? merged.progress : {}), image: local.progress.image },
    anySite: local.anySite,
    onboarded: local.onboarded,
    sync: local.sync,
  });
}

/** Whether a theme can travel through Chrome Sync (a picture backdrop is too big). */
export function isSyncable(t: Theme): boolean {
  return !t.builtIn && t.backdrop.kind !== 'image' && JSON.stringify(t).length < SYNC_ITEM_MAX - 200;
}

/** Themes that fit in Chrome Sync (no picture backdrop, small enough), newest first. */
export function syncableThemes(themes: Theme[]): Theme[] {
  return themes.filter(isSyncable).slice(0, SYNC_MAX_THEMES);
}

export type Tombstones = Record<string, number>;

export function pruneTombstones(t: Tombstones, now: number): Tombstones {
  const limit = now - TOMBSTONE_DAYS * 86_400_000;
  return Object.fromEntries(Object.entries(t).filter(([, at]) => typeof at === 'number' && at > limit));
}

/**
 * Local themes after receiving the synced ones: synced themes are added or
 * replace local copies; themes deleted elsewhere are removed; themes that
 * can't be synced (picture backdrop) stay as they are here, even when an older
 * copy without the picture comes back from another computer. Local order is
 * kept; themes new to this device come first.
 */
export function mergeSyncedThemes(local: Theme[], remoteRaw: unknown[], deleted: Tombstones): Theme[] {
  const pinned = new Set(local.filter((t) => !isSyncable(t)).map((t) => t.id));
  const remote = new Map(
    remoteRaw
      .map(parseTheme)
      .filter((t): t is Theme => !!t && !pinned.has(t.id))
      .map((t) => [t.id, t]),
  );
  const localIds = new Set(local.map((t) => t.id));
  const added = [...remote.values()].filter((t) => !localIds.has(t.id));
  const kept = local
    .filter((t) => pinned.has(t.id) || remote.has(t.id) || !(t.id in deleted))
    .map((t) => remote.get(t.id) ?? t);
  return [...added, ...kept];
}

/** Plans the writes that bring Chrome Sync up to date with this device's themes. */
export function planThemePush(
  local: Theme[],
  remote: Record<string, string>,
  deleted: Tombstones,
  now: number,
): { set: Record<string, Theme>; remove: string[]; deleted: Tombstones } {
  const want = syncableThemes(local);
  const set: Record<string, Theme> = {};
  for (const t of want) {
    const key = SYNC_THEME_PREFIX + t.id;
    if (remote[key] !== JSON.stringify(t)) set[key] = t;
  }
  const wanted = new Set(want.map((t) => SYNC_THEME_PREFIX + t.id));
  const localIds = new Set(local.map((t) => t.id));
  const remove: string[] = [];
  const nextDeleted = { ...deleted };
  for (const key of Object.keys(remote)) {
    if (wanted.has(key)) continue;
    remove.push(key);
    const id = key.slice(SYNC_THEME_PREFIX.length);
    // Gone from this device (deleted), not merely too big to sync: remember the deletion.
    if (!localIds.has(id)) nextDeleted[id] = now;
  }
  for (const t of want) delete nextDeleted[t.id];
  return { set, remove, deleted: pruneTombstones(nextDeleted, now) };
}
