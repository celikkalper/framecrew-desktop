import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { chatToolNames, type ChatTool, type ChatToolState } from '../../shared/chat';
import { commandById, withCommand } from '../../shared/commands';
import { strings, type Lang } from '../../shared/strings';
import { ChatBox } from './ChatBox';
import { ChatTerminal, type ToolHandle } from './ChatTerminal';
import { useAppState } from './useAppState';
import { Button } from '@/components/ui/button';

/** The left edge of the panel. The page moves with it, so the pointer is measured on the screen. */
function Edge({ label }: { label: string }) {
  const from = useRef<{ x: number; width: number } | null>(null);
  const width = (value: number) => void window.desktop.act('chatWidth', value);
  return (
    <div role="separator" aria-orientation="vertical" aria-label={label} tabIndex={0} className="w-1.5 shrink-0 cursor-col-resize bg-border hover:bg-strong focus-visible:bg-strong"
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => { event.currentTarget.setPointerCapture(event.pointerId); from.current = { x: event.screenX, width: window.innerWidth }; }}
      onPointerMove={(event) => { if (from.current) width(from.current.width + from.current.x - event.screenX); }}
      onLostPointerCapture={() => { from.current = null; }}
      onKeyDown={(event: KeyboardEvent) => {
        const step = { ArrowLeft: 40, ArrowRight: -40 }[event.key];
        if (step) { event.preventDefault(); width(window.innerWidth + step); }
      }} />
  );
}

function Begin({ tool, lang }: { tool: ChatToolState; lang: Lang }) {
  const s = strings[lang];
  const { act } = window.desktop;
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="strong" onClick={() => void act('newChat', tool.id)}>{s.newChat}</Button>
      {tool.setup !== 'command' && <Button onClick={() => void act('continueChat', tool.id)}>{s.continueChat}</Button>}
    </div>
  );
}

function Welcome({ tool, lang }: { tool: ChatToolState; lang: Lang }) {
  const s = strings[lang];
  const { act } = window.desktop;
  const name = chatToolNames[tool.id];
  return (
    <div className="grid h-full place-items-center overflow-auto p-4">
      <section className="w-full max-w-sm rounded-xl border bg-card p-5">
        <h2 className="text-base font-semibold">{name}</h2>
        <div className="mt-1 mb-4 grid gap-1.5 text-[13px] text-muted-foreground">
          <p>{tool.installed ? s.chatIntro(name) : s.toolMissing(name)}</p>
          {tool.installed && <p>{s.chatSignIn}</p>}
        </div>
        {tool.installed ? <>
          {tool.setup === 'chat' && <p className="mb-4 rounded-md bg-cell p-2.5 text-[13px]">{s.chatFirst}</p>}
          <Begin tool={tool} lang={lang} />
        </> : (
          <div className="flex flex-wrap gap-2">
            <Button variant="strong" onClick={() => void act('toolPage', tool.id)}>{s.toolPage}</Button>
            <Button onClick={() => void act('checkTools')}>{s.checkAgain}</Button>
          </div>
        )}
      </section>
    </div>
  );
}

export function ChatScreen() {
  const state = useAppState();
  const terminal = useRef<ToolHandle>(null);
  const [drafts, setDrafts] = useState<Partial<Record<ChatTool, string>>>({});
  const lang = state?.lang;
  useEffect(() => (lang && window.chat.onCommand((id, name) => {
    const command = commandById(name);
    if (command) setDrafts((all) => ({ ...all, [id]: withCommand(all[id] ?? '', command, lang) }));
  })) || undefined, [lang]);
  if (!state || !lang) return null;
  const { chat } = state;
  const s = strings[lang];
  const { act } = window.desktop;
  const tool = chat.tools.find(({ id }) => id === chat.tool)!;
  return (
    <div className="flex h-screen">
      <Edge label={s.resizeChat} />
      <main className="flex flex-1 flex-col">
        <h1 className="sr-only">{s.chat}</h1>
        <header className="flex flex-wrap items-center gap-1.5 border-b bg-card p-2">
          {chat.tools.map(({ id, running }) => (
            <Button key={id} aria-pressed={id === tool.id} onClick={() => void act('showChat', id)}>
              {chatToolNames[id]}{running && <span className="size-2 rounded-full bg-pass" role="img" aria-label={s.chatRuns} title={s.chatRuns} />}
            </Button>
          ))}
          <div className="ml-auto flex shrink-0 gap-1">
            {tool.running && <Button variant="ghost" onClick={() => void act('newChat', tool.id)}>{s.newChat}</Button>}
            <Button variant="ghost" size="icon-sm" aria-label={s.closeChat} title={s.closeChat} onClick={() => void act('closeChat')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </Button>
          </div>
        </header>
        {tool.session === null ? <Welcome tool={tool} lang={lang} /> : <>
          <div className="flex-1 overflow-hidden bg-[#0b222a] py-2 pl-2"><ChatTerminal key={tool.session} ref={terminal} session={tool.session} label={chatToolNames[tool.id]} font={chat.font} /></div>
          {tool.running && <ChatBox key={tool.id} tool={tool} lang={lang} font={chat.font} terminal={terminal} draft={drafts[tool.id] ?? ''} onDraft={(text) => setDrafts((all) => ({ ...all, [tool.id]: text }))} />}
          {!tool.running && <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-card p-2.5"><p className="text-[13px]">{s.chatEnded}</p><Begin tool={tool} lang={lang} /></div>}
        </>}
      </main>
    </div>
  );
}
