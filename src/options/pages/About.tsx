import { Bug, Code2, History, PanelRight, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LANG_NAMES, LANGS, resolveLang, type Lang, type MessageKey } from '../../shared/i18n.ts';
import { applyUpdate, CHANGELOG_URL, checkForUpdate, fromSource, type CheckResult } from '../../shared/updates.ts';
import { Field, Select, Switch } from '../../ui/controls.tsx';
import { useT } from '../../ui/i18n.tsx';
import { LogoMark } from '../../ui/Logo.tsx';
import { markWhatsNewSeen, useUpdateState } from '../../ui/UpdateNote.tsx';
import { Card, PageHead } from '../PageHead.tsx';
import type { PageProps } from '../types.ts';

/** The highlights `whatsNew.*` describe; for another version the card shows only the changelog link. */
export const WHATS_NEW_VERSION = '1.0.0';
const WHATS_NEW: MessageKey[] = ['whatsNew.1', 'whatsNew.2', 'whatsNew.3', 'whatsNew.4'];

export function AboutPage({ settings, update }: PageProps) {
  const t = useT();
  const version = chrome.runtime.getManifest().version;
  return (
    <>
      <PageHead title={t('about.title')} />
      <div className="about-hero">
        <LogoMark size={64} />
        <div>
          <h2 className="display">Auroreel</h2>
          <p className="muted">{t('app.tagline')}</p>
          <span className="badge">{t('about.version', { v: version })}</span>
        </div>
      </div>
      <div className="stack-16">
        <Card>
          <Field label={t('about.language')}>
            <Select<'auto' | Lang>
              value={settings.language}
              label={t('about.language')}
              onChange={(language) => update((s) => ({ ...s, language }))}
              options={[
                { value: 'auto', label: `${t('about.langAuto')} · ${LANG_NAMES[resolveLang('auto')]}` },
                ...LANGS.map((l) => ({ value: l, label: LANG_NAMES[l] })),
              ]}
            />
          </Field>
        </Card>
        <UpdatesCard settings={settings} update={update} />
        <Card
          title={t('panel.title')}
          hint={t('panel.hint')}
          actions={
            <button type="button" className="btn sm" onClick={() => void openSidePanel()}>
              <PanelRight size={14} />
              {t('panel.open')}
            </button>
          }
        >
          <Field label={t('panel.onClick')} hint={t('panel.onClickHint')}>
            <Switch
              checked={settings.panelOnClick}
              label={t('panel.onClick')}
              onChange={(panelOnClick) => update((s) => ({ ...s, panelOnClick }))}
            />
          </Field>
        </Card>
        <WhatsNewCard version={version} />
        <Card title={t('about.privacyTitle')}>
          <p className="muted">{t('about.privacy')}</p>
        </Card>
        <Card title={t('about.howTitle')}>
          <ul className="muted how">
            <li>{t('about.how1')}</li>
            <li>{t('about.how2')}</li>
            <li>{t('about.how3')}</li>
            <li>{t('about.how4')}</li>
          </ul>
        </Card>
        <div className="about-links">
          <a className="btn sm" href="https://github.com/Tanx-1811/auroreel" target="_blank" rel="noreferrer">
            <Code2 size={14} />
            {t('about.source')}
          </a>
          <a
            className="btn sm"
            href="https://github.com/Tanx-1811/auroreel/issues/new/choose"
            target="_blank"
            rel="noreferrer"
          >
            <Bug size={14} />
            {t('about.report')}
          </a>
          <a
            className="btn sm"
            href="https://github.com/Tanx-1811/auroreel/blob/main/docs/PRIVACY.md"
            target="_blank"
            rel="noreferrer"
          >
            <ShieldCheck size={14} />
            {t('about.policy')}
          </a>
        </div>
        <p className="faint small">{t('about.disclaimer')}</p>
      </div>
    </>
  );
}

async function openSidePanel() {
  const win = await chrome.windows.getCurrent();
  if (win.id !== undefined) await chrome.sidePanel.open({ windowId: win.id });
}

function UpdatesCard({ settings, update }: Pick<PageProps, 'settings' | 'update'>) {
  const t = useT();
  const pending = useUpdateState().ready;
  const [result, setResult] = useState<CheckResult | 'checking' | null>(null);
  const [source, setSource] = useState(false);
  useEffect(() => {
    void fromSource().then(setSource);
  }, []);
  const ready =
    pending ?? (result !== null && result !== 'checking' && result.status === 'ready' ? result.version : null);
  const check = async () => {
    setResult('checking');
    setResult(await checkForUpdate());
  };
  let message = '';
  if (result === 'checking') message = t('update.checking');
  else if (!ready && result?.status === 'latest') message = t('update.latest');
  else if (result?.status === 'throttled') message = t('update.throttled');
  else if (result?.status === 'error') message = t('update.error');
  return (
    <Card title={t('update.title')} hint={source ? t('update.sourceHint') : t('update.auto')}>
      {ready ? (
        <Field label={t('update.ready', { v: ready })} hint={t('update.readyHint')}>
          <button type="button" className="btn primary sm" onClick={applyUpdate}>
            {t('update.now')}
          </button>
        </Field>
      ) : result !== null && result !== 'checking' && result.status === 'source' ? (
        <Field label={t('update.sourceReady', { v: result.version })} hint={t('update.sourceHow')}>
          <a className="btn primary sm" href={result.url} target="_blank" rel="noreferrer">
            {t('update.sourceOpen')}
          </a>
        </Field>
      ) : (
        <Field
          label={t('about.version', { v: chrome.runtime.getManifest().version })}
          hint={<span role="status">{message}</span>}
        >
          <button type="button" className="btn sm" disabled={result === 'checking'} onClick={() => void check()}>
            <RefreshCw size={14} className={result === 'checking' ? 'spin' : undefined} />
            {t('update.check')}
          </button>
        </Field>
      )}
      <Field label={t('update.notify')} hint={t('update.notifyHint')}>
        <Switch
          checked={settings.updateNotices}
          label={t('update.notify')}
          onChange={(updateNotices) => update((s) => ({ ...s, updateNotices }))}
        />
      </Field>
    </Card>
  );
}

function WhatsNewCard({ version }: { version: string }) {
  const t = useT();
  const updated = useUpdateState().updated;
  // Reading it here counts as seen: the toolbar dot and the popup note go away.
  useEffect(() => {
    if (updated) void markWhatsNewSeen();
  }, [updated]);
  return (
    <Card
      title={t('update.whatsNewTitle', { v: version })}
      actions={
        <a className="btn sm" href={CHANGELOG_URL} target="_blank" rel="noreferrer">
          <History size={14} />
          {t('update.changelog')}
        </a>
      }
    >
      {version === WHATS_NEW_VERSION ? (
        <ul className="muted how">
          {WHATS_NEW.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
