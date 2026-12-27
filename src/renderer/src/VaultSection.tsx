import { useCallback, useEffect, useState } from 'react';
import { strings, type Lang } from '../../shared/strings';
import type { VaultAnswer, VaultChoice } from '../../shared/vault';
import { Button } from '@/components/ui/button';

/** The Obsidian vault of the shown office. `office` changes when another one is shown, opened or updated. */
export function VaultSection({ lang, office }: { lang: Lang; office: string }) {
  const s = strings[lang];
  const [answer, setAnswer] = useState<VaultAnswer | null>(null);
  const [note, setNote] = useState<'saved' | 'failed' | null>(null);
  const [busy, setBusy] = useState(false);
  const look = useCallback(async () => setAnswer(await window.desktop.getVault()), []);
  useEffect(() => {
    setNote(null);
    void look();
    window.addEventListener('focus', look);
    return () => window.removeEventListener('focus', look);
  }, [look, office]);

  if (!answer) return null;
  if (!answer.ok) return <p className="text-[13px] text-muted-foreground">{answer.problem === 'old' ? s.vaultOld : s.vaultClosed}</p>;
  const { status, target } = answer.vault;
  const { folder } = answer;
  async function change(ask: () => Promise<VaultChoice>) {
    setBusy(true);
    const result = await ask();
    setBusy(false);
    if (result !== 'cancelled') setNote(result);
    await look();
  }

  return (
    <div className="grid gap-2 text-[13px]">
      {target
        ? <div className="rounded-md border bg-cell p-2.5">
          <p className={`font-medium ${status === 'on' ? 'text-pass' : status === 'away' ? 'text-danger' : ''}`}>{status === 'on' ? s.vaultOn : status === 'away' ? s.vaultAway : s.vaultManual}</p>
          <p className="truncate font-mono text-xs text-muted-foreground" title={target}>{target}</p>
        </div>
        : <p className="text-muted-foreground">{s.vaultOff}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={busy} onClick={() => void change(() => window.desktop.chooseVault(folder))}>{target ? s.vaultOther : s.vaultChoose}</Button>
        {target && status !== 'away' && <Button disabled={busy} onClick={() => void window.desktop.openVault(folder)}>{s.vaultOpen}</Button>}
        {target && <Button variant="ghost" disabled={busy} onClick={() => void change(() => window.desktop.leaveVault(folder))}>{s.vaultLeave}</Button>}
        <span className={note === 'failed' ? 'text-danger' : 'text-pass'} role="status">{note === 'saved' ? s.vaultSaved : note === 'failed' ? s.vaultFailed : ''}</span>
      </div>
      <p className="text-xs text-muted-foreground">{s.vaultHint}</p>
    </div>
  );
}
