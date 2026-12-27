import { spawn, type IPty } from 'node-pty';
import type { ChatOutput, ChatTool } from '../shared/chat';
import { chatEnvironment, launchOf } from './chatTools';

/** Enough to draw the chat again after its page was reloaded. */
const kept = 1_000_000;
const isSize = (value: unknown): value is number => Number.isInteger(value) && Number(value) > 1 && Number(value) < 1000;

interface Session { id: number; folder: string; tool: ChatTool; pty: IPty; running: boolean; output: string; seen: boolean; ended: Promise<void>;
  /** Chats the office knew before this one began, and whether this one has reached it since. */
  before: Set<string>; connected: boolean }

/** The running tools, one per folder and tool. They go on while the panel or the window is hidden. */
export class ChatSessions {
  private sessions: Session[] = [];
  private last = 0;
  private size = { cols: 80, rows: 30 };

  constructor(private listeners: { onOutput(output: ChatOutput): void; onChange(): void }) {}

  of(folder: string, tool: ChatTool) { return this.sessions.find((session) => session.folder === folder && session.tool === tool) ?? null; }
  running(folder?: string) { return this.sessions.filter((session) => session.running && (!folder || session.folder === folder)); }

  async start(folder: string, tool: ChatTool, file: string, how: { resume: boolean; auto: boolean }, known: string[] = []) {
    const before = this.of(folder, tool);
    if (before) { await this.end([before]); this.sessions = this.sessions.filter((session) => session !== before); }
    const { program, args } = launchOf(file, how);
    const pty = spawn(program, args, { cwd: folder, env: chatEnvironment(process.env), name: 'xterm-256color', ...this.size });
    let ended = () => {};
    const session: Session = { id: this.last += 1, folder, tool, pty, running: true, output: '', seen: false, ended: new Promise((resolve) => { ended = resolve; }), before: new Set(known), connected: false };
    this.sessions.push(session);
    pty.onData((data) => {
      session.output = (session.output + data).slice(-kept);
      this.listeners.onOutput({ session: session.id, data });
    });
    pty.onExit(() => { session.running = false; ended(); this.listeners.onChange(); });
    this.listeners.onChange();
  }

  /** The chats the office knows now. A new one of the same tool is the one that began last. */
  meet(folder: string, clients: { id: string; platform: string | null }[]) {
    for (const session of this.running(folder)) session.connected ||= clients.some(({ id, platform }) => platform === session.tool && !session.before.has(id));
  }

  /** The page shows this chat from now on. */
  attach(id: unknown) {
    const session = this.sessions.find((one) => one.id === id);
    if (!session) return;
    this.listeners.onOutput({ session: session.id, data: session.output, whole: true, seen: session.seen });
    session.seen = true;
  }

  input(id: unknown, data: unknown) {
    if (typeof data === 'string') this.sessions.find((one) => one.id === id && one.running)?.pty.write(data);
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
