import { useEffect, useState } from 'react';
import type { RulesAnswer } from '../../shared/rules';
import { strings, type Lang } from '../../shared/strings';
import { Button } from '@/components/ui/button';

/** The rules of the shown office: the built-in ones to read, the user's own to write. `office` changes when another one is shown, opened or updated. */
export function RulesSection({ lang, office }: { lang: Lang; office: string }) {
  const s = strings[lang];
  const [answer, setAnswer] = useState<RulesAnswer | null>(null);
  const [chosen, setChosen] = useState('general');
  /** What was typed but not saved yet, for each entry. */
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [note, setNote] = useState<'saved' | 'failed' | null>(null);
  const folder = answer?.ok ? answer.book.folder : null;

  useEffect(() => {
    let left = false;
    // Asked again whenever the user comes back: the rules may have been changed in Obsidian.
    const look = () => void window.desktop.getRules().then((next) => { if (!left) setAnswer(next); });
    look();
    window.addEventListener('focus', look);
    return () => { left = true; window.removeEventListener('focus', look); };
  }, [office]);
  useEffect(() => { setDrafts({}); setNote(null); }, [folder]);
  // While the office is closed its own rules are not known: everything typed counts.
  const unsaved = Object.entries(drafts).some(([id, typed]) => !answer?.ok || typed !== answer.book.items.find((one) => one.id === id)?.own);
  useEffect(() => { window.desktop.rulesUnsaved(unsaved); }, [unsaved]);

  if (!answer) return null;
  if (!answer.ok) return <p className="rounded-xl border bg-card p-4 text-[13px]">{answer.problem === 'old' ? s.rulesOld : s.rulesClosed}</p>;
  const { book } = answer;
  const item = book.items.find(({ id }) => id === chosen) ?? book.items[0]!;
  const text = drafts[item.id] ?? item.own;
  const changed = (id: string, own: string) => drafts[id] !== undefined && drafts[id] !== own;
  const choose = (id: string) => { setChosen(id); setNote(null); };

  async function save(next: string) {
    const { id } = item;
    const result = await window.desktop.saveRules({ folder: book.folder, id, text: next });
    if (result === 'cancelled') return;
    setNote(result);
    if (result !== 'saved') return;
    setAnswer({ ok: true, book: { ...book, items: book.items.map((one) => (one.id === id ? { ...one, own: next.trim() } : one)) } });
    setDrafts(({ [id]: _saved, ...others }) => others);
  }

  const entry = ({ id, name, own }: (typeof book.items)[number]) => (
    <li key={id}>
      <button type="button" aria-current={id === item.id} onClick={() => choose(id)}
        className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-accent aria-[current=true]:bg-selected aria-[current=true]:font-semibold">
        <span>{name[lang]}</span>
        {(own || changed(id, own)) && <span className={`size-2 shrink-0 rounded-full ${changed(id, own) ? 'border border-foreground' : 'bg-pass'}`} role="img" aria-label={changed(id, own) ? s.rulesUnsaved : s.rulesOwnThere} />}
      </button>
    </li>
  );

  return (
    <div className="grid items-start gap-3 sm:grid-cols-[210px_minmax(0,1fr)]">
      <nav className="max-h-44 overflow-auto rounded-xl border bg-card p-2 sm:max-h-none" aria-label={s.rules}>
        <ul>{book.items.slice(0, 1).map(entry)}</ul>
        <h2 className="px-2.5 pt-3 pb-1 text-xs font-semibold text-muted-foreground">{s.agents}</h2>
        <ul>{book.items.slice(1).map(entry)}</ul>
      </nav>
      <section className="rounded-xl border bg-card p-4">
        <h2 className="text-base font-semibold">{item.name[lang]}</h2>
        <h3 className="mt-3 text-[13px] font-semibold">{s.rulesBuiltIn}</h3>
        <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-[13px]">{item.summary[lang].map((line) => <li key={line}>{line}</li>)}</ul>
        <details className="mt-3 text-[13px]" key={item.id}>
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{s.rulesWhole}</summary>
          <pre lang="en" className="mt-2 max-h-72 overflow-auto rounded-md bg-muted p-2.5 font-mono text-xs whitespace-pre-wrap">{item.text}</pre>
        </details>
        <label className="mt-5 block text-[13px] font-semibold" htmlFor="own-rules">{s.rulesOwn}</label>
        <p className="text-[13px] text-muted-foreground">{item.id === 'general' ? s.rulesOwnAll : s.rulesOwnOne}</p>
        <textarea id="own-rules" rows={6} maxLength={book.limit} value={text} placeholder={item.id === 'general' ? s.rulesExampleAll : s.rulesExampleOne}
          onChange={({ target }) => { setDrafts({ ...drafts, [item.id]: target.value }); setNote(null); }}
          className="mt-2 block w-full resize-y rounded-md border bg-cell p-2.5 text-[13px] placeholder:text-muted-foreground" />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button variant="strong" disabled={!changed(item.id, item.own)} onClick={() => void save(text)}>{s.save}</Button>
          <Button disabled={!item.own} onClick={() => void save('')}>{s.rulesReset}</Button>
          <span className={`text-[13px] ${note === 'failed' ? 'text-danger' : 'text-pass'}`} role="status">{note === 'saved' ? s.rulesSaved : note === 'failed' ? s.rulesFailed : ''}</span>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{s.rulesFixed}</p>
      </section>
    </div>
  );
}
