import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { chatFont, type ChatToolState } from '../../shared/chat';
import { channelIn, forChannel, goOn, groupsFor, mainFor, setupOffice, withCommand, type Command, type Side } from '../../shared/commands';
import { strings, type Lang } from '../../shared/strings';
import { officeThere, startsWork } from './chatSend';
import type { ToolHandle } from './ChatTerminal';
import { Button } from '@/components/ui/button';

/** Keys that go to the tool while the box is empty, so its questions can be answered from here. */
type Key = Parameters<ToolHandle['press']>[0];
const keys: Record<string, Key> = { ArrowUp: 'up', ArrowDown: 'down', Enter: 'enter', Escape: 'escape' };

/** The commands for what is open in the office, in groups. Choosing one only writes it into the box. */
function CommandList({ side, lang, onChoose }: { side: Side; lang: Lang; onChoose(command: Command): void }) {
  const s = strings[lang];
  return (
    <section id="chat-commands" aria-label={s.allCommands} className="mb-2 max-h-[min(24rem,45vh)] overflow-auto rounded-md bg-cell p-2.5">
      <p className="mb-2 text-[13px] text-muted-foreground">{s.allCommandsHint}</p>
      <div className="grid gap-3">
        {groupsFor(side).map(({ name, commands }) => (
          <div key={name.en} role="group" aria-label={name[lang]}>
            <h2 className="mb-1 text-[13px] font-semibold">{name[lang]}</h2>
            <ul className="grid gap-1">
              {commands.map((command) => (
                <li key={command.id}>
                  <button type="button" onClick={() => onChoose(command)} className="w-full rounded-md border bg-card px-2.5 py-1.5 text-left hover:border-strong hover:bg-selected">
                    <span className="block text-[13px] font-semibold">{command.text[lang].replace(/:$/, '')}</span>
                    <span className="block text-xs text-muted-foreground">{command.meaning[lang]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** An ordinary box to write in, under the tool's own screen. */
export function ChatBox({ tool, channel, side, lang, font, terminal, draft, onDraft }: {
  tool: ChatToolState; channel: string | null; side: Side; lang: Lang; font: number; terminal: RefObject<ToolHandle | null>; draft: string; onDraft(text: string): void;
}) {
  const s = strings[lang];
  const box = useRef<HTMLTextAreaElement>(null);
  const whole = useRef<HTMLDivElement>(null);
  /** When the last Enter went to the tool. */
  const sentAt = useRef(0);
  const [open, setOpen] = useState<'help' | 'commands' | null>(null);
  const [sending, setSending] = useState(false);
  const [refused, setRefused] = useState(false);
  /** 'waiting' for the office's tools, or they did not come and the user decides. */
  const [office, setOffice] = useState<'waiting' | 'missing' | null>(null);
  const connected = useRef(tool.connected);
  connected.current = tool.connected;

  const write = (text: string) => { setRefused(false); setOffice(null); onDraft(text); };
  const choose = (command: Command) => { if (sending) return; write(withCommand(draft, command, lang, channel)); setOpen(null); box.current?.focus(); };
  const press = (key: Key) => {
    // An Enter just after another, or after sending, must not answer a question that has only now appeared.
    if (key === 'enter' && (sending || Date.now() - sentAt.current < 1000)) return;
    if (key === 'enter') sentAt.current = Date.now();
    terminal.current?.press(key);
  };
  useEffect(() => {
    if (open !== 'commands') return;
    const close = (event: PointerEvent) => { if (!whole.current?.contains(event.target as Node)) setOpen(null); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  /** '' when the office shows that no channel is chosen; the calendar and the statistics leave it as it was. */
  const chosen = channel ?? (side.places.length ? '' : null);
  useEffect(() => { const next = forChannel(draft, chosen, lang); if (!sending && next !== draft) onDraft(next); }, [chosen]); // eslint-disable-line react-hooks/exhaustive-deps
  const typed = useRef<string | null>(null);
  // After a text that was not typed here, such as a command from a button, the cursor belongs to its end.
  useEffect(() => { if (typed.current !== draft) box.current?.setSelectionRange(draft.length, draft.length); }, [draft]);
  const send = async () => {
    if (sending || !draft.trim() || !terminal.current) return;
    setSending(true); setRefused(false);
    // Antigravity connects to the office only when the first message is there, so there is nothing to wait for.
    // Pressing Send again after the notice sends it all the same. A folder that is not set up yet has no office tools to wait for.
    if (tool.id === 'claude' && tool.setup === 'done' && startsWork(draft) && !connected.current && office !== 'missing') {
      setOffice('waiting');
      if (!await officeThere(() => connected.current)) { setOffice('missing'); setSending(false); return; }
    }
    setOffice(null);
    if (!terminal.current) { setSending(false); return; }
    const taken = await terminal.current.send(draft);
    sentAt.current = Date.now();
    setSending(false);
    const named = channelIn(draft);
    if (taken && named && tool.session !== null) window.chat.channel(tool.session, named);
    if (taken) onDraft(''); else setRefused(true);
    box.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Enter' && event.shiftKey) return;
    if (draft) {
      if (event.key === 'Enter') { event.preventDefault(); if (!event.repeat) void send(); }
      return;
    }
    const key = keys[event.key];
    if (!key) return;
    event.preventDefault();
    if (key !== 'enter' || !event.repeat) press(key);
  };
  const size = (step: number) => void window.desktop.act('chatFont', font + step);

  return (
    <div ref={whole} className="border-t bg-card p-2" onKeyDownCapture={(event) => { if (open && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(null); box.current?.focus(); } }}>
      {open === 'commands' && <CommandList side={side} lang={lang} onChoose={choose} />}
      {open === 'help' && (
        <section id="chat-help" aria-label={s.chatHelp} className="mb-2 max-h-56 overflow-auto rounded-md bg-cell p-2.5 text-[13px]">
          <ul className="grid gap-1.5">
            {s.chatHelpItems.map(([title, text]) => <li key={title}><b className="font-semibold">{title}</b> {text}</li>)}
          </ul>
        </section>
      )}
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {(tool.setup === 'chat' ? [setupOffice, goOn] : mainFor(side)).map((command) => <Button key={command.id} onClick={() => choose(command)}>{command.text[lang].replace(/:$/, '')}</Button>)}
        <Button aria-expanded={open === 'commands'} aria-controls={open === 'commands' ? 'chat-commands' : undefined} onClick={() => setOpen(open === 'commands' ? null : 'commands')}>
          {s.allCommands}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-3.5" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </Button>
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <div role="group" aria-label={s.answer} className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[13px] text-muted-foreground max-[440px]:hidden" aria-hidden="true">{s.answer}</span>
          <Button size="icon-sm" aria-label={s.answerUp} title={s.answerUp} onClick={() => press('up')}>↑</Button>
          <Button size="icon-sm" aria-label={s.answerDown} title={s.answerDown} onClick={() => press('down')}>↓</Button>
          <Button title={s.answerChooseHint} onClick={() => press('enter')}>{s.answerChoose}</Button>
          <Button title={s.answerCancelHint} onClick={() => press('escape')}>{s.answerCancel}</Button>
        </div>
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="icon-sm" aria-label={s.smallerText} title={s.smallerText} disabled={font <= chatFont.min} onClick={() => size(-1)}>A−</Button>
          <Button variant="ghost" size="icon-sm" aria-label={s.largerText} title={s.largerText} disabled={font >= chatFont.max} onClick={() => size(1)}>A+</Button>
          <Button variant="ghost" aria-expanded={open === 'help'} aria-controls={open === 'help' ? 'chat-help' : undefined} onClick={() => setOpen(open === 'help' ? null : 'help')}>{s.chatHelp}</Button>
        </div>
      </div>
      {office === 'waiting' && <p role="status" className="mb-2 text-[13px] text-muted-foreground">{s.chatWaitsForOffice}</p>}
      {office === 'missing' && !tool.connected && <p role="alert" className="mb-2 text-[13px] text-danger">{s.chatWithoutOffice}</p>}
      {refused && <p role="alert" className="mb-2 text-[13px] text-danger">{s.chatRefused}</p>}
      <div className="flex items-end gap-1.5">
        <textarea ref={box} autoFocus rows={2} value={draft} readOnly={sending} aria-label={s.chatWrite} placeholder={s.chatWrite}
          className="field-sizing-content max-h-40 min-h-13 flex-1 resize-none outline-offset-0 rounded-md border bg-background/20 px-2.5 py-1.5 placeholder:text-muted-foreground"
          onChange={(event) => { typed.current = event.target.value; write(event.target.value); }} onKeyDown={onKeyDown} />
        <Button variant="strong" disabled={sending || !draft.trim()} onClick={() => void send()}>{s.chatSend}</Button>
      </div>
    </div>
  );
}
