import { waitingUpdates } from '../../shared/appState';
import { strings } from '../../shared/strings';
import { Badge } from './Badge';
import { Logo } from './Logo';
import { RequirementList } from './RequirementList';
import { useAppState } from './useAppState';
import { Button } from '@/components/ui/button';

export function StartScreen() {
  const state = useAppState();
  if (!state) return null;

  const { start: { phase, progress, install, problem, details }, folder, requirements, lang, appUpdate } = state;
  const s = strings[lang];
  const updates = waitingUpdates(state.folders.find(({ current }) => current)?.newVersion ?? null, appUpdate);
  const { act } = window.desktop;
  const working = phase === 'starting' || phase === 'preparing' || phase === 'installing' || phase === 'updating' || phase === 'open';
  const [title, body] = {
    choose: [s.welcomeTitle, s.welcomeText],
    installing: [s.installingTitle, s.installingText],
    preparing: [s.preparingTitle, s.preparingText],
    starting: [s.startingTitle, s.startingText],
    updating: [s.updatingTitle, s.updatingText],
    open: [s.startingTitle, s.startingText],
    closed: [s.closedTitle, s.closedText],
    error: [s.errorTitle, s[problem ?? 'failed']],
  }[phase] as [string, string];
  const canStart = Boolean(folder) && (phase === 'closed' || (phase === 'error' && (problem === 'failed' || problem === 'noNode')));
  const ready = Boolean(requirements?.node.ok && requirements.git.ok);

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <nav className="fixed top-3 right-3 flex gap-2 [&_[data-variant=outline]]:bg-card">
        <Button className="relative" onClick={() => void act('openSettings')}>{s.settings}<Badge count={updates} label={s.updatesReady(updates)} /></Button>
        <Button aria-haspopup="menu" onClick={({ currentTarget }) => { const { left, bottom } = currentTarget.getBoundingClientRect(); void act('officesMenu', { x: left, y: bottom + 4 }); }}>{s.offices}</Button>
      </nav>
      <section className="w-full max-w-md rounded-xl border bg-card p-6" aria-live={install ? 'off' : 'polite'}>
        <Logo className={`size-9 ${working ? 'animate-pulse' : ''}`} />
        <h1 className="mt-4 text-lg font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{body}</p>
        {working && install && (
          <div className="mt-4">
            <div className="flex justify-between gap-3 text-[13px]"><span>{s.installSteps[install.step]}</span><span className="font-semibold tabular-nums">{s.percent(install.percent)}</span></div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-selected" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={install.percent} aria-valuetext={`${s.installSteps[install.step]}, ${s.percent(install.percent)}`}>
              <div className="h-full rounded-full bg-pass transition-[width] duration-500" style={{ width: `${install.percent}%` }} />
            </div>
          </div>
        )}
        {working && progress && !install && <p className="mt-3 truncate font-mono text-xs text-muted-foreground" title={progress}>{progress}</p>}
        {folder && phase !== 'choose' && phase !== 'installing' && problem !== 'installFailed' && <p className="mt-3 truncate rounded-md bg-muted px-2.5 py-1.5 font-mono text-xs" title={folder}>{folder}</p>}
        {details && <pre className="mt-3 max-h-48 overflow-auto rounded-md bg-muted p-2.5 font-mono text-xs whitespace-pre-wrap">{details}</pre>}
        {(phase === 'choose' || problem === 'noNode') && <RequirementList requirements={requirements} s={s} />}
        {!working && (
          <div className="mt-5 flex flex-wrap gap-2">
            {canStart && <Button variant="strong" onClick={() => void act('startOffice')}>{phase === 'closed' ? s.startButton : s.retry}</Button>}
            <Button variant={canStart ? 'outline' : 'strong'} onClick={() => void act('chooseFolder')}>{phase === 'choose' ? s.existing : s.otherFolder}</Button>
            {(phase === 'choose' || problem === 'installFailed') && <Button disabled={phase === 'choose' && !ready} onClick={() => void act('installOffice')}>{problem === 'installFailed' ? s.retry : s.installNew}</Button>}
            {problem === 'failed' && <Button onClick={() => void act('openLog')}>{s.openLog}</Button>}
          </div>
        )}
      </section>
    </main>
  );
}
