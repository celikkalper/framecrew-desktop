import { useCallback, useEffect, useState } from 'react';
import type { RemovedAnswer, RemovedResult } from '../../shared/removed';
import { strings, type Lang } from '../../shared/strings';
import { Button } from '@/components/ui/button';

/** The channels taken off the shown office. `office` changes when another one is shown, opened or updated. */
export function RemovedSection({ lang, office }: { lang: Lang; office: string }) {
  const s = strings[lang];
  const [answer, setAnswer] = useState<RemovedAnswer | null>(null);
  const [problem, setProblem] = useState<Exclude<RemovedResult, 'done' | 'cancelled'> | null>(null);
  const [busy, setBusy] = useState(false);
  const look = useCallback(async () => setAnswer(await window.desktop.getRemoved()), []);
  useEffect(() => {
    setProblem(null);
    void look();
    window.addEventListener('focus', look);
    return () => window.removeEventListener('focus', look);
  }, [look, office]);

  if (!answer) return <p className="text-[13px] text-muted-foreground">{s.removedReading}</p>;
  if (!answer.ok) return <p className="text-[13px] text-muted-foreground">{answer.problem === 'old' ? s.removedOld : s.removedClosed}</p>;
  const { folder, channels } = answer;
  const locale = lang === 'tr' ? 'tr-TR' : 'en-GB';
  const size = (bytes: number) => `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(bytes / (bytes >= 1e9 ? 1e9 : 1e6))} ${bytes >= 1e9 ? 'GB' : 'MB'}`;
  async function change(ask: () => Promise<RemovedResult>) {
    setBusy(true);
    setProblem(null);
    const result = await ask();
    setBusy(false);
    if (result !== 'done' && result !== 'cancelled') setProblem(result);
    await look();
  }

  return (
    <div className="grid gap-2 text-[13px]">
      {channels.length === 0 && <p className="text-muted-foreground">{s.removedNone}</p>}
      {channels.length > 0 && <ul className="grid gap-2">
        {channels.map(({ slug, name, videoCount, bytes, removedAt }) => (
          <li key={slug} className="flex items-center justify-between gap-3 rounded-md border bg-cell p-2.5">
            <div>
              <p className="truncate font-medium" title={name}>{name}</p>
              <p className="text-xs text-muted-foreground">{[s.removedVideos(videoCount), bytes === null ? '' : size(bytes), removedAt ? new Date(removedAt).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : ''].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <Button size="xs" disabled={busy} onClick={() => void change(() => window.desktop.restoreRemoved(folder, slug))}>{s.removedRestore}</Button>
              <Button size="xs" className="text-danger" disabled={busy} onClick={() => void change(() => window.desktop.deleteRemoved(folder, slug, name))}>{s.removedDelete}</Button>
            </div>
          </li>
        ))}
      </ul>}
      {problem && <p className="text-danger" role="alert">{s.removedProblems[problem]}</p>}
      <p className="text-xs text-muted-foreground">{s.removedHint}</p>
    </div>
  );
}
