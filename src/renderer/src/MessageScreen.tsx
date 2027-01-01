import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Message } from '../../shared/message';
import { Logo } from './Logo';
import { useAppState } from './useAppState';
import { Button } from '@/components/ui/button';

const signs = {
  info: { path: 'M12 11v5M12 8h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', look: 'text-pass' },
  question: { path: 'M9.2 9.3a2.9 2.9 0 1 1 4.3 2.6c-.9.5-1.5 1.1-1.5 2.1M12 17h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', look: 'text-foreground' },
  warning: { path: 'M12 9v4.5M12 17h.01M10.4 4.2 2.6 17.6A1.9 1.9 0 0 0 4.2 20.5h15.6a1.9 1.9 0 0 0 1.6-2.9L13.6 4.2a1.9 1.9 0 0 0-3.2 0Z', look: 'text-danger' },
};

/** A notice or question of the app, in a small window of its own. */
export function MessageScreen() {
  const state = useAppState();
  const [message, setMessage] = useState<Message | null>(null);
  const card = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { void window.message.get().then(setMessage); }, []);
  const ready = state !== null && message !== null;
  useLayoutEffect(() => {
    if (!ready) return;
    // The fonts decide how many lines there are.
    const fit = () => { if (card.current && text.current) window.message.height(card.current.offsetHeight + text.current.scrollHeight - text.current.clientHeight); };
    void document.fonts.ready.then(() => { fit(); first.current?.focus(); });
    // A font that comes later, or a window that did not take the height it was given.
    document.fonts.addEventListener('loadingdone', fit);
    addEventListener('resize', fit);
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') window.message.answer(message.cancelId); };
    addEventListener('keydown', key);
    return () => { removeEventListener('keydown', key); removeEventListener('resize', fit); document.fonts.removeEventListener('loadingdone', fit); };
  }, [ready, message]);
  if (!ready) return null;
  const { path, look } = signs[message.type];
  return (
    <main ref={card} role="alertdialog" aria-labelledby="message" aria-describedby={message.detail ? 'detail' : undefined} className="flex max-h-screen flex-col border border-strong bg-card">
      <header className="flex shrink-0 items-center gap-2 border-b bg-cell px-4 py-2 text-xs font-semibold text-muted-foreground select-none [-webkit-app-region:drag] [&_svg]:size-4"><Logo />{message.title}</header>
      <div ref={text} className="grid min-h-0 grid-cols-[auto_1fr] gap-3 overflow-y-auto p-4">
        <span className={`grid size-9 place-content-center rounded-lg bg-accent ${look}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true"><path d={path} /></svg></span>
        <div className="self-center">
          <h1 id="message" className="text-[15px] font-semibold wrap-anywhere">{message.message}</h1>
          {message.detail && <p id="detail" tabIndex={message.detail.length > 600 ? 0 : undefined} className="mt-1.5 max-h-80 overflow-auto text-[13px] wrap-anywhere whitespace-pre-line text-muted-foreground">{message.detail}</p>}
        </div>
      </div>
      <footer className="flex shrink-0 flex-wrap justify-end gap-2 px-4 pb-4">
        {message.buttons.map((label, index) => <Button key={label} ref={index === message.defaultId ? first : undefined} variant={index === 0 ? 'strong' : 'outline'} className="max-w-full" onClick={() => window.message.answer(index)}>{label}</Button>)}
      </footer>
    </main>
  );
}
