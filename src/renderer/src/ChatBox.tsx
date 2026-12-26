import { useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { chatFont, type ChatToolState } from '../../shared/chat';
import { strings, type Lang } from '../../shared/strings';
import type { ToolHandle } from './ChatTerminal';
import { Button } from '@/components/ui/button';

/** Keys that go to the tool while the box is empty, so its questions can be answered from here. */
const keys: Record<string, 'up' | 'down' | 'enter' | 'escape'> = { ArrowUp: 'up', ArrowDown: 'down', Enter: 'enter', Escape: 'escape' };

/** An ordinary box to write in, under the tool's own screen. */
export function ChatBox({ tool, lang, font, terminal, draft, onDraft }: {
  tool: ChatToolState; lang: Lang; font: number; terminal: RefObject<ToolHandle | null>; draft: string; onDraft(text: string): void;
}) {
  const s = strings[lang];
  const box = useRef<HTMLTextAreaElement>(null);
  const sentAt = useRef(0);
  const [help, setHelp] = useState(false);
  const [sending, setSending] = useState(false);
  const [refused, setRefused] = useState(false);

  const write = (text: string) => { setRefused(false); onDraft(text); };
  const add = (text: string) => { write(draft.trim() ? `${draft.trimEnd()} ${text}` : text); box.current?.focus(); };
  const send = async () => {
    if (sending || !draft.trim() || !terminal.current) return;
    setSending(true); setRefused(false);
    const taken = await terminal.current.send(draft);
    sentAt.current = Date.now();
    setSending(false);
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
    // A second Enter just after sending must not answer a question that has only now appeared.
    if (key === 'enter' && (event.repeat || sending || Date.now() - sentAt.current < 1000)) return;
    terminal.current?.press(key);
  };
  const size = (step: number) => void window.desktop.act('chatFont', font + step);

  return (
    <div className="border-t bg-card p-2">
      {help && (
        <section id="chat-help" aria-label={s.chatHelp} className="mb-2 max-h-56 overflow-auto rounded-md bg-cell p-2.5 text-[13px]">
          <ul className="grid gap-1.5">
            {s.chatHelpItems.map(([title, text]) => <li key={title}><b className="font-semibold">{title}</b> {text}</li>)}
          </ul>
        </section>
      )}
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {(tool.setup === 'chat' ? [s.sayingSetup, s.sayingContinue] : [s.sayingVideo, s.sayingContinue]).map((text) => <Button key={text} onClick={() => add(text)}>{text}</Button>)}
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="icon-sm" aria-label={s.smallerText} title={s.smallerText} disabled={font <= chatFont.min} onClick={() => size(-1)}>A−</Button>
          <Button variant="ghost" size="icon-sm" aria-label={s.largerText} title={s.largerText} disabled={font >= chatFont.max} onClick={() => size(1)}>A+</Button>
          <Button variant="ghost" aria-expanded={help} aria-controls={help ? 'chat-help' : undefined} onClick={() => setHelp(!help)}>{s.chatHelp}</Button>
        </div>
      </div>
      {refused && <p role="alert" className="mb-2 text-[13px] text-danger">{s.chatRefused}</p>}
      <div className="flex items-end gap-1.5">
        <textarea ref={box} autoFocus rows={2} value={draft} readOnly={sending} aria-label={s.chatWrite} placeholder={s.chatWrite}
          className="field-sizing-content max-h-40 min-h-13 flex-1 resize-none outline-offset-0 rounded-md border bg-background/20 px-2.5 py-1.5 placeholder:text-muted-foreground"
          onChange={(event) => write(event.target.value)} onKeyDown={onKeyDown} />
        <Button variant="strong" disabled={sending || !draft.trim()} onClick={() => void send()}>{s.chatSend}</Button>
      </div>
    </div>
  );
}
