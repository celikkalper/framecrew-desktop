import { useEffect, useState } from 'react';
import type { AutoApproveAnswer } from '../../shared/approvals';
import { strings, type Lang } from '../../shared/strings';
import { Check } from './Check';

/** What goes on without asking. The first is for all chats of the app, the second is kept by the shown office. */
export function AutoSection({ lang, office, chatAuto }: { lang: Lang; office: string; chatAuto: boolean }) {
  const s = strings[lang];
  const [answer, setAnswer] = useState<AutoApproveAnswer | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let left = false;
    setFailed(false);
    void window.desktop.getAutoApprove().then((next) => { if (!left) setAnswer(next); });
    return () => { left = true; };
  }, [office]);
  const change = async (on: boolean) => {
    if (!answer?.ok) return;
    const saved = await window.desktop.saveAutoApprove(answer.folder, on);
    setFailed(!saved);
    if (saved) setAnswer({ ...answer, on });
  };
  const hint = failed ? s.vaultFailed : answer?.ok === false ? (answer.problem === 'old' ? s.autoApproveOld : s.autoApproveClosed) : s.autoApproveHint;
  return (
    <div className="grid gap-3">
      <Check title={s.chatAuto} hint={s.chatAutoHint} checked={chatAuto} onChange={(on) => void window.desktop.act('setChatAuto', on)} />
      <Check title={s.autoApprove} hint={hint} checked={answer?.ok === true && answer.on} disabled={!answer?.ok} onChange={(on) => void change(on)} />
    </div>
  );
}
