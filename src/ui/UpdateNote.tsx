import { ArrowUpCircle, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { applyUpdate, parseUpdateState, UPDATE_KEY, writeUpdate, type UpdateState } from '../shared/updates.ts';
import { useT } from './i18n.tsx';

/** What the service worker recorded about new versions, kept current while the page is open. */
export function useUpdateState(): UpdateState {
  const [state, setState] = useState<UpdateState>({});
  useEffect(() => {
    let live = true;
    void chrome.storage.local.get(UPDATE_KEY).then((got) => live && setState(parseUpdateState(got[UPDATE_KEY])));
    const on = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && changes[UPDATE_KEY]) setState(parseUpdateState(changes[UPDATE_KEY].newValue));
    };
    chrome.storage.onChanged.addListener(on);
    return () => {
      live = false;
      chrome.storage.onChanged.removeListener(on);
    };
  }, []);
  return state;
}

/** Closes the "updated to …" note (and the toolbar badge with it). */
export const markWhatsNewSeen = () => writeUpdate(({ updated: _u, ...rest }) => rest);

/**
 * A one-line note: a new version waiting to install ("Update now"), or the version just installed ("What's new").
 * Nothing when neither applies or the user turned the notices off.
 */
export function UpdateNote({ enabled, onWhatsNew }: { enabled: boolean; onWhatsNew: () => void }) {
  const t = useT();
  const update = useUpdateState();
  if (!enabled) return null;
  if (update.ready) {
    return (
      <div className="update-note" role="status">
        <ArrowUpCircle size={16} aria-hidden />
        <span className="grow">{t('update.ready', { v: update.ready })}</span>
        <button type="button" className="btn primary sm" onClick={applyUpdate}>
          {t('update.now')}
        </button>
      </div>
    );
  }
  if (update.updated) {
    return (
      <div className="update-note" role="status">
        <Sparkles size={16} aria-hidden />
        <span className="grow">{t('update.updated', { v: update.updated.to })}</span>
        <button type="button" className="btn sm" onClick={onWhatsNew}>
          {t('update.whatsNew')}
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={t('common.close')}
          title={t('common.close')}
          onClick={() => void markWhatsNewSeen()}
        >
          <X size={15} />
        </button>
      </div>
    );
  }
  return null;
}
