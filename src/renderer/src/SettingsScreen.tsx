import { useState, type ReactNode } from 'react';
import { waitingUpdates, type AppUpdate } from '../../shared/appState';
import { strings } from '../../shared/strings';
import { Ai33Section } from './Ai33Section';
import { AutoSection } from './AutoSection';
import { Badge } from './Badge';
import { Check } from './Check';
import { GuideSection } from './GuideSection';
import { LookSection } from './LookSection';
import { RemovedSection } from './RemovedSection';
import { RulesSection } from './RulesSection';
import { VaultSection } from './VaultSection';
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

const Version = ({ value }: { value: string | null }) => (value ? <span className="text-[13px] font-semibold tabular-nums">{value}</span> : null);

export function SettingsScreen() {
  const state = useAppState();
  const [tab, setTab] = useState<'app' | 'rules' | 'guide'>('app');
  if (!state) return null;
  const { lang, theme, folders, installed, openAtLogin, chatAuto, appVersion, appUpdate, start } = state;
  const s = strings[lang];
  const { act } = window.desktop;
  const busy = start.phase === 'installing' || start.phase === 'updating';
  const shown = folders.find(({ current }) => current);
  const appNote: Partial<Record<AppUpdate['status'], string>> = { checking: s.lookingForUpdate, current: s.upToDate, ready: s.appReady(appUpdate.version ?? ''), available: s.appAvailable(appUpdate.version ?? ''), downloading: s.downloading(appUpdate.version ?? '', appUpdate.percent ?? 0), failed: s.updateFailed };
  const office = JSON.stringify([shown?.folder, shown?.open, shown?.version]);
  const updates = waitingUpdates(shown?.newVersion ?? null, appUpdate);

  return (
    <main className="grid gap-3 p-4">
      <h1 className="sr-only">{s.settings}</h1>
      <div className="flex gap-2 [&_button:not([aria-pressed=true])]:bg-card">
        <Button className="relative" aria-pressed={tab === 'app'} onClick={() => setTab('app')}>{s.general}{tab !== 'app' && <Badge count={updates} label={s.updatesReady(updates)} />}</Button>
        <Button aria-pressed={tab === 'rules'} onClick={() => setTab('rules')}>{s.rules}</Button>
        <Button aria-pressed={tab === 'guide'} onClick={() => setTab('guide')}>{s.guide}</Button>
      </div>
      {/* Kept while the other tab is shown, so nothing typed is lost. */}
      <div hidden={tab !== 'rules'}><RulesSection lang={lang} office={office} /></div>
      {tab === 'guide' && <GuideSection lang={lang} />}
      <div className={tab === 'app' ? 'grid gap-3' : 'hidden'}>
      <Section title={s.updates}>
        <div className="grid gap-2">
          <Row title={s.appName} note={appNote[appUpdate.status]}><Version value={appVersion} /></Row>
          {shown && <Row title={s.office} note={shown.newVersion ? s.newOffice(shown.newVersion) : shown.version ? undefined : s.noVersion}><Version value={shown.version} /></Row>}
        </div>
        <div className="mt-3 flex items-center gap-3 border-t pt-3">
          <Button className="relative" variant={updates ? 'strong' : 'outline'} disabled={busy} onClick={() => void act('update')}>{s.update}<Badge count={updates} label={s.updatesReady(updates)} /></Button>
          <p className="text-xs text-muted-foreground">{s.updateHint}</p>
        </div>
      </Section>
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
          {shown && <Button variant="ghost" onClick={() => void act('openLog')}>{s.openLog}</Button>}
        </div>
        {shown && <div className="mt-3 border-t pt-3"><Row title={s.officeScreen}>
          <Button size="icon-sm" title={s.zoomOut} aria-label={s.zoomOut} onClick={() => void act('zoomOffice', -0.5)}>−</Button>
          <Button size="icon-sm" title={s.zoomIn} aria-label={s.zoomIn} onClick={() => void act('zoomOffice', 0.5)}>+</Button>
          <Button onClick={() => void act('zoomOffice', 0)}>{s.zoomReset}</Button>
          <Button onClick={() => void act('reloadOffice')}>{s.reload}</Button>
          <Button onClick={() => void act('fullScreen')}>{s.fullScreen}</Button>
        </Row></div>}
        {folders.length > 1 && <p className="mt-2 text-xs text-muted-foreground">{s.removeHint}</p>}
      </Section>
      <Section title={shown && folders.length > 1 ? `${s.removedTitle}: ${shown.name}` : s.removedTitle}><RemovedSection lang={lang} office={office} /></Section>
      <Section title={s.autoTitle}><AutoSection lang={lang} office={office} chatAuto={chatAuto} /></Section>
      <Section title={shown && folders.length > 1 ? `Obsidian: ${shown.name}` : 'Obsidian'}><VaultSection lang={lang} office={office} /></Section>
      <Section title={s.ai33Title}><Ai33Section lang={lang} office={office} /></Section>
      <Section title={s.appearance}>
        <div className="grid gap-3">
          <Row title={s.language}>
            {([['tr', 'Türkçe'], ['en', 'English']] as const).map(([id, name]) => <Button key={id} aria-pressed={lang === id} onClick={() => void act('setLang', id)}>{name}</Button>)}
          </Row>
          <Row title={s.theme}>
            {([['auto', s.themeAuto], ['day', s.themeDay], ['night', s.themeNight]] as const).map(([id, name]) => <Button key={id} aria-pressed={theme === id} onClick={() => void act('setTheme', id)}>{name}</Button>)}
          </Row>
          <LookSection lang={lang} look={state.look} time={state.time} />
        </div>
      </Section>
      <Section title={s.startup}>
        <Check title={s.openAtLogin} hint={installed ? s.openAtLoginHint : s.onlyInstalled} checked={openAtLogin} disabled={!installed} onChange={(on) => void act('setOpenAtLogin', on)} />
      </Section>
      </div>
    </main>
  );
}
