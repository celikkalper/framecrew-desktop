import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { forCard, setUpCommand, sideFrom, withCommand } from '../../shared/commands';
import { chatToolNames, mostChats, type ChatInfo, type ChatToolState } from '../../shared/chat';
import { terminalOf } from '../../shared/looks';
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
      {tool.setup !== 'command' && !tool.chats.some(({ running }) => running) && <Button onClick={() => void act('continueChat', tool.id)}>{s.continueChat}</Button>}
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

/** A chat begun on the card of another channel than the open one: nothing is known of its side, so it has all commands. */
const everything = sideFrom(null);

/** The frame blinks while a chat waits for the user, as on the office's channel cards. */
const waitingClass = 'data-waiting:animate-waiting data-waiting:border-primary data-waiting:ring-2 data-waiting:ring-primary';
const waits = ({ running, asks }: ChatInfo) => running && asks;
const hasTabs = ({ chats }: ChatToolState) => chats.length > 1 || chats.some(({ channel }) => channel);

/** One tab per chat, once a tool has more than one or it is known for which channel the only one works. */
function ChatTabs({ tool: { chats, session }, lang }: { tool: ChatToolState; lang: Lang }) {
  const s = strings[lang];
  const { act } = window.desktop;
  const nameOf = ({ id, channel, number }: ChatInfo) => (!channel ? s.chatNumber(number) : chats.some((other) => other.id !== id && other.channel === channel) ? `${channel} (${number})` : channel);
  return (
    <nav aria-label={s.openChats} className="flex flex-wrap gap-1.5 border-b bg-card p-2">
      {chats.map((chat) => {
        const shown = chat.id === session;
        const name = nameOf(chat);
        const state = !chat.running ? s.chatOver : chat.asks ? s.chatYourTurn : chat.quiet ? s.chatIdle : s.chatRuns;
        return (
          <div key={chat.id} className="flex min-w-0 items-center gap-0.5">
            <Button aria-pressed={shown} data-waiting={waits(chat) || undefined} title={`${name}: ${state}`} className={`min-w-0 ${waitingClass}`} onClick={() => void act('openChat', chat.id)}>
              <span className="max-w-40 truncate">{name}</span>
              {chat.running && <span className={`size-2 shrink-0 rounded-full ${chat.asks ? 'bg-[#d97706]' : chat.quiet ? 'bg-muted-foreground' : 'bg-pass'}`} aria-hidden="true" />}
              {shown ? <span className="sr-only">{state}</span> : <span className="text-xs font-normal">{state}</span>}
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={s.endThisChat(name)} title={s.endThisChat(name)} onClick={() => void act('endChat', chat.id)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-3.5" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </Button>
          </div>
        );
      })}
    </nav>
  );
}

export function ChatScreen() {
  const state = useAppState();
  const terminal = useRef<ToolHandle>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const lang = state?.lang;
  useEffect(() => window.chat.onCommand(({ session, command, channel, lang: words }) => setDrafts((all) => ({ ...all, [session]: withCommand(all[session] ?? '', setUpCommand(command), words, channel) }))), []);
  if (!state || !lang) return null;
  const { chat } = state;
  const s = strings[lang];
  const { act } = window.desktop;
  const tool = chat.tools.find(({ id }) => id === chat.tool)!;
  const shown = tool.chats.find(({ id }) => id === tool.session);
  const own = shown?.own ? shown.channel : null;
  const full = tool.chats.filter(({ running }) => running).length >= mostChats;
  return (
    <div className="flex h-screen">
      <Edge label={s.resizeChat} />
      <main className="flex flex-1 flex-col">
        <h1 className="sr-only">{s.chat}</h1>
        <header className="flex flex-wrap items-center gap-1.5 border-b bg-card p-2">
          {chat.tools.map(({ id, chats }) => {
            // Only while the tab of the waiting chat is not on the screen itself.
            const waiting = chats.some(waits) && (id !== tool.id || !hasTabs(tool));
            return <Button key={id} aria-pressed={id === tool.id} data-waiting={waiting || undefined} title={waiting ? `${chatToolNames[id]}: ${s.chatYourTurn}` : undefined} className={waitingClass} onClick={() => void act('showChat', id)}>
              {chatToolNames[id]}{chats.some(({ running }) => running) && <span className="size-2 rounded-full bg-pass" role="img" aria-label={s.chatRuns} title={s.chatRuns} />}
            </Button>;
          })}
          <div className="ml-auto flex shrink-0 gap-1">
            {tool.running && <Button variant="ghost" disabled={full} title={full ? s.chatsFull(mostChats) : s.newChatHint} onClick={() => void act('newChat', tool.id)}>{s.newChat}</Button>}
            <Button variant="ghost" size="icon-sm" aria-label={s.closeChat} title={s.closeChat} onClick={() => void act('closeChat')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </Button>
          </div>
        </header>
        {hasTabs(tool) && <ChatTabs tool={tool} lang={lang} />}
        {tool.session === null ? <Welcome tool={tool} lang={lang} /> : <>
          <div className="flex-1 overflow-hidden bg-(--terminal) py-2 pl-2" style={{ '--terminal': terminalOf(state.look.palette).background } as CSSProperties}><ChatTerminal palette={state.look.palette} key={tool.session} ref={terminal} session={tool.session} label={chatToolNames[tool.id]} font={chat.font} /></div>
          {tool.running && <ChatBox key={tool.session} tool={tool} channel={own ?? chat.channel} side={own && own !== chat.channel ? everything : chat.side} lang={lang} font={chat.font} terminal={terminal} draft={drafts[tool.session] ?? (own ? forCard(own, lang) : '')} onDraft={(text) => setDrafts((all) => ({ ...all, [tool.session!]: text }))} />}
          {!tool.running && <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-card p-2.5"><p className="text-[13px]">{s.chatEnded}</p><Begin tool={tool} lang={lang} /></div>}
        </>}
      </main>
    </div>
  );
}
