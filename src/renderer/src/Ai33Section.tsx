import { useCallback, useEffect, useState } from 'react';
import type { Ai33Answer } from '../../shared/ai33';
import { strings, type Lang } from '../../shared/strings';
import { Button } from '@/components/ui/button';

/** The key for voices from ai33. It is pasted on a page in the browser, so it is never in this window. */
export function Ai33Section({ lang, office }: { lang: Lang; office: string }) {
  const s = strings[lang];
  const [answer, setAnswer] = useState<Ai33Answer | null>(null);
  const [note, setNote] = useState<'opened' | 'failed' | null>(null);
  const look = useCallback(async () => setAnswer(await window.desktop.getAi33()), []);
  useEffect(() => {
    setNote(null);
    void look();
    // Coming back from the browser: the new key counts at once.
    const back = () => { setNote(null); void look(); };
    window.addEventListener('focus', back);
    return () => window.removeEventListener('focus', back);
  }, [look, office]);

  if (!answer) return null;
  if (!answer.ok) return <p className="text-[13px] text-muted-foreground">{answer.problem === 'old' ? s.ai33Old : s.ai33Closed}</p>;
  const { folder, key: { chosen, saved, accepted, credits } } = answer;
  return (
    <div className="grid gap-2 text-[13px]">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <div>
          <p className={`font-medium ${accepted === false ? 'text-danger' : accepted ? 'text-pass' : ''}`}>{!saved ? s.ai33None : accepted === false ? s.ai33Refused : s.ai33Saved}</p>
          {saved && accepted !== false && <p className="text-muted-foreground">{credits === null ? s.ai33Unknown : s.ai33Credits(credits)}</p>}
        </div>
        <Button className="shrink-0" onClick={() => void window.desktop.changeAi33Key(folder).then((opened) => setNote(opened ? 'opened' : 'failed'))}>{saved ? s.ai33Change : s.ai33Add}</Button>
      </div>
      <p className={note === 'failed' ? 'text-danger' : 'text-pass'} role="status" hidden={!note}>{note === 'failed' ? s.ai33Failed : s.ai33Opened}</p>
      <p className="text-xs text-muted-foreground">{s.ai33Hint}{chosen ? '' : ` ${s.ai33NotChosen}`}</p>
    </div>
  );
}
