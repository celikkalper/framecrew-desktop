import { useState, type ReactNode } from 'react';
import type { AppUpdate } from '../../shared/appState';
import { strings } from '../../shared/strings';
import { RulesSection } from './RulesSection';
import { useAppState } from './useAppState';
import { Button } from '@/components/ui/button';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="rounded-xl border bg-card p-4">
    <h2 className="text-sm font-semibold">{title}</h2>
    <div className="mt-3">{children}</div>
  </section>
);
const Row = ({ title, note, children }: { title: string; note?: string; children?: ReactNode }) => (
  <div className="flex min-h-8 items-center justify-between gap-3">
    <div className="text-[13px]"><p className="font-medium">{title}</p>{note && <p className="text-muted-foreground">{note}</p>}</div>
    <div className="flex shrink-0 gap-2">{children}</div>
  </div>
);

export function SettingsScreen() {
  const state = useAppState();
  const [tab, setTab] = useState<'app' | 'rules'>('app');
  if (!state) return null;
  const { lang, theme, folders, installed, openAtLogin, appVersion, appUpdate, start } = state;
  const s = strings[lang];
  const { act } = window.desktop;
  const busy = start.phase === 'installing' || start.phase === 'updating';
  const shown = folders.find(({ current }) => current);
  const appNote: Partial<Record<AppUpdate['status'], string>> = { checking: s.lookingForUpdate, ready: s.appReady(appUpdate.version ?? ''), downloading: s.downloading(appUpdate.version ?? '', appUpdate.percent ?? 0), failed: s.updateFailed };
  const news = [shown?.newVersion ? s.newOffice(shown.newVersion) : '', appNote[appUpdate.status] ?? ''].filter(Boolean).join(' · ');
  const versions = [s.appVersion(appVersion), ...(shown?.version ? [s.officeVersion(shown.version)] : [])].join(' · ');

  return (
    <main className="grid gap-3 p-4">
      <h1 className="sr-only">{s.settings}</h1>
      <div className="flex gap-2 [&_button:not([aria-pressed=true])]:bg-card">
        <Button aria-pressed={tab === 'app'} onClick={() => setTab('app')}>{s.general}</Button>
        <Button aria-pressed={tab === 'rules'} onClick={() => setTab('rules')}>{s.rules}</Button>
      </div>
      {/* Kept while the other tab is shown, so nothing typed is lost. */}
      <div hidden={tab !== 'rules'}><RulesSection lang={lang} office={JSON.stringify([shown?.folder, shown?.open, shown?.version])} /></div>
      <div className={tab === 'app' ? 'grid gap-3' : 'hidden'}>
      <Section title={s.offices}>
        <ul className="grid gap-2">
          {folders.map(({ folder, name, current, open, version, waiting }) => (
            <li key={folder} className="flex items-center justify-between gap-3 rounded-md border bg-cell p-2.5">
              <div className="text-[13px]">
                <p className="truncate font-medium">{name}</p>
                <p className="truncate font-mono text-xs text-muted-foreground" title={folder}>{folder}</p>
                <p className="text-xs text-muted-foreground">{[version && s.officeVersion(version), open ? s.open : s.closed, waiting ? s.waiting(waiting) : ''].filter(Boolean).join(', ')}</p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                {current ? <span className="px-2 text-xs font-medium text-pass">{s.shown}</span> : <>
                  <Button size="xs" disabled={busy} onClick={() => void act('showFolder', folder)}>{s.showThis}</Button>
                  <Button size="xs" variant="ghost" disabled={busy} onClick={() => void act('removeFolder', folder)}>{s.remove}</Button>
                </>}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void act('chooseFolder')}>{s.addFolder}</Button>
          <Button disabled={busy} onClick={() => void act('installOffice')}>{s.installNew}</Button>
        </div>
        {folders.length > 1 && <p className="mt-2 text-xs text-muted-foreground">{s.removeHint}</p>}
      </Section>
      <Section title={s.updates}>
        <Row title={versions} note={news || s.updateHint}>
          <Button variant={appUpdate.status === 'ready' || shown?.newVersion ? 'strong' : 'outline'} disabled={busy} onClick={() => void act('update')}>{s.update}</Button>
        </Row>
      </Section>
      <Section title={s.appearance}>
        <div className="grid gap-3">
          <Row title={s.language}>
            {([['tr', 'Türkçe'], ['en', 'English']] as const).map(([id, name]) => <Button key={id} aria-pressed={lang === id} onClick={() => void act('setLang', id)}>{name}</Button>)}
          </Row>
          <Row title={s.theme}>
            {([['auto', s.themeAuto], ['day', s.themeDay], ['night', s.themeNight]] as const).map(([id, name]) => <Button key={id} aria-pressed={theme === id} onClick={() => void act('setTheme', id)}>{name}</Button>)}
          </Row>
        </div>
      </Section>
      <Section title={s.startup}>
        <label className="flex items-start gap-2.5 text-[13px]">
          <input type="checkbox" className="mt-0.5 size-4 accent-pass" checked={openAtLogin} disabled={!installed} onChange={(event) => void act('setOpenAtLogin', event.target.checked)} />
          <span><span className="font-medium">{s.openAtLogin}</span><br /><span className="text-muted-foreground">{installed ? s.openAtLoginHint : s.onlyInstalled}</span></span>
        </label>
      </Section>
      </div>
    </main>
  );
}
