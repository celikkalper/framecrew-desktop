import { randomUUID } from 'node:crypto';
import { spawn, type IPty } from 'node-pty';
import type { ChatInfo, ChatOutput, ChatTool } from '../shared/chat';
import { chatEnvironment, launchOf } from './chatTools';
import type { Client, Work } from './officeEvents';
import { ProgramStatus, statusReply } from './programStatus';

/** Enough to draw the chat again after its page was reloaded. */
const kept = 1_000_000;
const isSize = (value: unknown): value is number => Number.isInteger(value) && Number(value) > 1 && Number(value) < 1000;

/** A tool at work moves its clock or its text at least every second. */
const still = 4000;

/** Antigravity writes "⚑ 1 needs you" into the window's title while a question is open. Null: no title in this text. */
export const asksIn = (text: string) => {
  const title = [...text.matchAll(/\x1b\]0;([^\x07\x1b]*)(?:\x07|\x1b\\)/g)].at(-1)?.[1];
  return title === undefined ? null : /^⚑ \d+ needs? you\b/.test(title);
};
/** Whether the user wrote something here: keys such as the arrows and the terminal's own answers are none. */
export const isText = (data: string) => /[^\x00-\x20\x7f]/.test(data.replace(/\x1b(?:[\]P_^X][^\x07\x1b]*(?:\x07|\x1b\\)|\[[0-9;:<=>?]*[ -/]*[@-~]|O?.)/g, ''));
/** A title may arrive in two pieces. */
const longestTitle = 500;

interface Session extends ChatInfo { folder: string; tool: ChatTool; pty: IPty; output: string; seen: boolean; ended: Promise<void>;
  /** Chats the office knew before this one began, and whether this one has reached it since. */
  before: Set<string>; client: string | null;
  /** The office's tools in this chat give this name back to the office. */
  token: string;
  /** The job its channel was last taken from. */
  work: string;
  /** Nothing was sent yet, so the chat goes by the channel that is open on the office screen. */
  fresh: boolean;
  /** Text waits in its input line. */
  written: boolean; timer?: NodeJS.Timeout }

const key = (folder: string, tool: ChatTool) => `${tool} ${folder}`;

/** The running tools, several per folder and tool. They go on while the panel or the window is hidden. */
export class ChatSessions {
  private sessions: Session[] = [];
  /** The one on the screen, for each folder and tool. */
  private shown = new Map<string, number>();
  private last = 0;
  private size = { cols: 80, rows: 30 };

  constructor(private listeners: { onOutput(output: ChatOutput): void; onChange(): void }, private stillAfter = still) {}

  all(folder: string, tool: ChatTool) { return this.sessions.filter((session) => session.folder === folder && session.tool === tool); }
  /** The chat that is shown. */
  of(folder: string, tool: ChatTool) { const all = this.all(folder, tool); return all.find(({ id }) => id === this.shown.get(key(folder, tool))) ?? all.at(-1) ?? null; }
  find(id: unknown) { return this.sessions.find((session) => session.id === id) ?? null; }
  running(folder?: string) { return this.sessions.filter((session) => session.running && (!folder || session.folder === folder)); }

  /** Opens one more chat. It takes the place of the shown one only when that has ended. */
  start(folder: string, tool: ChatTool, file: string, how: { resume: boolean; auto: boolean }, known: string[] = [], channel: string | null = null, own = false) {
    const { program, args } = launchOf(file, how);
    const token = randomUUID();
    // The terminal layer of Windows itself keeps our answer from Claude Code, see programStatus.ts; the newer one that node-pty brings passes it on.
    const pty = spawn(program, args, { cwd: folder, env: { ...chatEnvironment(process.env), FRAMECREW_CHAT: token }, name: 'xterm-256color', useConptyDll: tool === 'claude', ...this.size });
    // On Windows what is still on its way to a tool that ends fails, and node-pty listens to nobody there: it would be an uncaught error of the app.
    (pty as unknown as { _agent?: { inSocket?: NodeJS.EventEmitter } })._agent?.inSocket?.on('error', () => {});
    let ended = () => {};
    const old = this.of(folder, tool);
    if (old && !old.running) this.sessions = this.sessions.filter((session) => session !== old);
    const taken = this.all(folder, tool).map(({ number }) => number);
    let number = 1;
    while (taken.includes(number)) number += 1;
    const session: Session = { id: this.last += 1, number, channel, own, quiet: false, asks: false, folder, tool, pty, running: true, output: '', seen: false, ended: new Promise((resolve) => { ended = resolve; }), before: new Set(known), client: null, token, work: '', fresh: !own, written: false };
    this.sessions.push(session);
    this.shown.set(key(folder, tool), session.id);
    this.moved(session);
    const status = new ProgramStatus();
    pty.onData((data) => {
      session.output = (session.output + data).slice(-kept);
      // Antigravity says it in its title, Claude Code in reports of its own once it knows that they are read.
      if (status.read(data).asked) pty.write(statusReply);
      const asks = tool === 'claude' ? status.blocked : asksIn(session.output.slice(-(data.length + longestTitle)));
      if (asks !== null && asks !== session.asks) { session.asks = asks; this.listeners.onChange(); }
      this.moved(session);
      this.listeners.onOutput({ session: session.id, data });
    });
    pty.onExit(() => { session.running = false; clearTimeout(session.timer); ended(); this.listeners.onChange(); });
    this.listeners.onChange();
  }

  private moved(session: Session) {
    clearTimeout(session.timer);
    if (session.quiet) { session.quiet = false; this.listeners.onChange(); }
    if (session.running) session.timer = setTimeout(() => { session.quiet = true; this.listeners.onChange(); }, this.stillAfter);
  }

  show(id: unknown) {
    const session = this.find(id);
    if (session) this.shown.set(key(session.folder, session.tool), session.id);
  }

  /** Ends one chat and takes it off the screen; the one beside it is shown. */
  async close(id: unknown) {
    const session = this.find(id);
    if (!session) return;
    await this.end([session]);
    const all = this.all(session.folder, session.tool);
    const next = all[all.indexOf(session) + 1] ?? all[all.indexOf(session) - 1];
    if (next && this.of(session.folder, session.tool) === session) this.show(next.id);
    this.sessions = this.sessions.filter((one) => one !== session);
  }

  /** Another channel, or none, was opened on the office screen: a shown chat without a first message is for that one. */
  follow(folder: string, channel: string | null) {
    for (const session of this.running(folder)) if (session.fresh && this.of(folder, session.tool) === session) session.channel = channel;
  }

  setChannel(id: unknown, channel: unknown) {
    const session = this.find(id);
    if (!session || typeof channel !== 'string' || !channel) return;
    session.channel = channel.slice(0, 80);
    session.fresh = false;
    this.listeners.onChange();
  }

  /**
   * The chats the office knows now, and what they work on. An office before 1.36.5 does not say which chat is which:
   * there each new one of a tool belongs to the oldest chat here that has none yet.
   */
  meet(folder: string, clients: Client[], works: Work[] = []) {
    for (const session of this.running(folder)) {
      const own = clients.findLast(({ chat }) => chat === session.token);
      if (own) session.client = own.id;
      else session.client ??= clients.find(({ id, platform, chat }) => !chat && platform === session.tool && !session.before.has(id) && !this.sessions.some(({ client }) => client === id))?.id ?? null;
      // The job knows best, whatever was open on the screen.
      const work = own && works.findLast(({ client }) => client === own.id);
      if (!work || session.work === `${work.job} ${work.channel}`) continue;
      session.work = `${work.job} ${work.channel}`;
      session.channel = work.channel.slice(0, 80);
      session.fresh = false;
    }
  }

  /** The page shows this chat from now on. */
  attach(id: unknown) {
    const session = this.sessions.find((one) => one.id === id);
    if (!session) return;
    this.listeners.onOutput({ session: session.id, data: session.output, whole: true, seen: session.seen });
    session.seen = true;
  }

  input(id: unknown, data: unknown) {
    const session = this.sessions.find((one) => one.id === id && one.running);
    if (!session || typeof data !== 'string') return;
    session.written ||= isText(data);
    // From its first message on, a chat keeps its channel, or has none, whatever is opened on the screen. Only its job says otherwise.
    if (session.written && data.includes('\r')) { session.written = false; session.fresh = false; }
    session.pty.write(data);
  }

  resize(id: unknown, cols: unknown, rows: unknown) {
    if (!isSize(cols) || !isSize(rows)) return;
    this.size = { cols, rows };
    // It throws for a tool that has ended a moment ago, before its end is reported.
    try { this.sessions.find((one) => one.id === id && one.running)?.pty.resize(cols, rows); } catch { /* nothing left to resize */ }
  }

  /** Ends chats and waits for it, though not for long. Both tools keep their chats, so they can be continued. */
  async end(sessions = this.sessions) {
    const open = sessions.filter(({ running }) => running);
    for (const { pty } of open) pty.kill();
    await Promise.race([Promise.all(open.map(({ ended }) => ended)), new Promise((resolve) => setTimeout(resolve, 3000))]);
  }

  async forget(folder: string) {
    await this.end(this.sessions.filter((session) => session.folder === folder));
    this.sessions = this.sessions.filter((session) => session.folder !== folder);
  }
}
