import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { asksIn, ChatSessions, isText } from '../src/main/chatSessions';
import { ProgramStatus } from '../src/main/programStatus';
import { chatEnvironment, findTool, launchOf, setupOf } from '../src/main/chatTools';

vi.mock('electron', () => ({ BaseWindow: class {}, WebContentsView: class {} }));

let dir: string;
const write = (name: string, text = '') => { const file = path.join(dir, name); mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text); return file; };
beforeEach(() => { dir = mkdtempSync(path.join(tmpdir(), 'chat ş & -')); });
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));

it.runIf(process.platform === 'win32')('finds the tools in the search path and where their installers put them', () => {
  const script = write('npm/agy.cmd');
  const env = { PATH: `.;relative;${path.join(dir, 'npm')}`, LOCALAPPDATA: dir };
  expect(findTool('antigravity', env)).toBe(script);
  const program = write('agy/bin/agy.exe');
  expect(findTool('antigravity', env)).toBe(program);
  expect(findTool('antigravity', { PATH: 'npm' })).toBeNull();
});

it('starts a tool only with its fixed command', () => {
  expect(launchOf('C:\\a b\\claude.exe', { resume: false })).toEqual({ program: 'C:\\a b\\claude.exe', args: [] });
  expect(launchOf('C:\\a b\\claude.exe', { resume: true }).args).toEqual(['--continue']);
  expect(launchOf('C:\\a b\\claude.exe', { resume: true, auto: true }).args).toEqual(['--continue', '--permission-mode', 'auto']);
  expect(launchOf('C:\\a b\\claude.cmd', { resume: false, auto: true }, { ComSpec: 'cmd' }).args).toBe('/d /s /c ""C:\\a b\\claude.cmd" --permission-mode auto"');
  expect(launchOf('C:\\a b\\claude.cmd', { resume: true }, { ComSpec: 'cmd' })).toEqual({ program: 'cmd', args: '/d /s /c ""C:\\a b\\claude.cmd" --continue"' });
});

it('keeps the settings of the user but not those of the chat that started the app', () => {
  const language = process.platform === 'darwin' ? { LANG: 'en_US.UTF-8' } : {};
  expect(chatEnvironment({ A: '1', CLAUDE_CODE_USE_X: '1', ELECTRON_RUN_AS_NODE: '1' })).toEqual({ ...language, A: '1', CLAUDE_CODE_USE_X: '1', COLORTERM: 'truecolor' });
  expect(chatEnvironment({ A: '1', CLAUDECODE: '1', CLAUDE_CODE_ENTRYPOINT: 'x' })).toEqual({ ...language, A: '1', COLORTERM: 'truecolor' });
});

it('knows whether the office is prepared for a tool', () => {
  expect([setupOf('claude', dir), setupOf('antigravity', dir)]).toEqual(['chat', 'command']);
  write('.claude/agents/scriptwriter.md'); write('GEMINI.md'); write('.agents/mcp_config.json', '{"mcpServers":{"other":{}}}');
  expect([setupOf('claude', dir), setupOf('antigravity', dir)]).toEqual(['done', 'command']);
  write('.agents/mcp_config.json', '{"mcpServers":{"office":{}}}');
  expect(setupOf('antigravity', dir)).toBe('done');
});

it.runIf(process.platform === 'win32')('runs a tool in its folder, passes keys on and ends it', async () => {
  const file = write('claude.cmd', '@echo off\r\necho started %1\r\nset /p answer=\r\necho got %answer%\r\nset /p rest=\r\n');
  let output = '';
  const sessions = new ChatSessions({ onOutput: ({ data, whole }) => { output = whole ? data : output + data; }, onChange: () => {} });
  sessions.start(dir, 'claude', file, { resume: true, auto: false });
  const { id } = sessions.of(dir, 'claude')!;
  await vi.waitFor(() => expect(output).toContain('started --continue'), 8000);
  sessions.input(id, 5); sessions.resize(id, 'x', 3); sessions.input(99, 'no');
  sessions.input(id, 'merhaba\r');
  await vi.waitFor(() => expect(output).toContain('got merhaba'), 8000);
  sessions.attach(id);
  expect(output).toContain('started --continue');
  expect(sessions.running(dir)).toHaveLength(1);
  await sessions.end();
  expect(sessions.running()).toHaveLength(0);
}, 20_000);

it.runIf(process.platform === 'win32')('takes a new size while a tool is ending', async () => {
  const file = write('claude.cmd', '@exit /b 3\r\n');
  const sessions = new ChatSessions({ onOutput: () => {}, onChange: () => {} });
  sessions.start(dir, 'claude', file, { resume: false, auto: false });
  const { id } = sessions.of(dir, 'claude')!;
  await vi.waitFor(() => { sessions.resize(id, 90, 30); expect(sessions.running()).toHaveLength(0); }, { timeout: 8000, interval: 20 });
}, 20_000);

it.runIf(process.platform === 'win32')('ends chats while something is still being typed into them', async () => {
  // Without a listener the failed write is an uncaught error, which fails the run.
  const file = write('agy.cmd', '@echo off\r\necho ready\r\n:again\r\nset /p rest=\r\ngoto again\r\n');
  const sessions = new ChatSessions({ onOutput: () => {}, onChange: () => {} });
  for (let n = 0; n < 4; n += 1) sessions.start(dir, 'antigravity', file, { resume: false, auto: false });
  const all = sessions.all(dir, 'antigravity') as unknown as { id: number; output: string }[];
  await vi.waitFor(() => expect(all.every(({ output }) => output.includes('ready'))).toBe(true), 8000);
  for (const { id } of all) for (let n = 0; n < 5; n += 1) sessions.input(id, 'x\r');
  await sessions.end();
  expect(sessions.running()).toHaveLength(0);
}, 20_000);

it.runIf(process.platform === 'win32')('runs several chats of one tool, each with its own office connection', async () => {
  const file = write('agy.cmd', '@echo off\r\nset /p rest=\r\n');
  const sessions = new ChatSessions({ onOutput: () => {}, onChange: () => {} }, 300);
  const start = (known: string[] = []) => { sessions.start(dir, 'antigravity', file, { resume: false, auto: false }, known); return sessions.of(dir, 'antigravity')!; };
  const one = start(['old']), two = start(['old']);
  const client = (id: string) => ({ id, platform: 'antigravity' });
  sessions.meet(dir, [client('old'), client('a')]);
  expect([one.client, two.client]).toEqual(['a', null]);
  sessions.meet(dir, [client('old'), client('a'), client('b')]);
  expect(two.client).toBe('b');
  expect([one.number, two.number, sessions.running(dir).length]).toEqual([1, 2, 2]);
  await vi.waitFor(() => expect(one.quiet && two.quiet).toBe(true), 8000);
  sessions.setChannel(one.id, 'Margin'); sessions.setChannel(two.id, 7);
  expect(sessions.all(dir, 'antigravity').map(({ channel }) => channel)).toEqual(['Margin', null]);
  sessions.show(one.id);
  await sessions.close(one.id);
  expect([sessions.of(dir, 'antigravity'), two.running]).toEqual([two, true]);
  expect(start().number).toBe(1);
  sessions.input(sessions.of(dir, 'antigravity')!.id, 'x\r');
  await vi.waitFor(() => expect(sessions.running(dir)).toHaveLength(1), 8000);
  start();
  expect(sessions.all(dir, 'antigravity')).toHaveLength(2);
  await sessions.end();
}, 30_000);

it.runIf(process.platform === 'win32')('names a chat after the channel of its own job, whatever order the chats reach the office in', async () => {
  const file = write('agy.cmd', '@echo off\r\necho token %FRAMECREW_CHAT%\r\nset /p rest=\r\n');
  const sessions = new ChatSessions({ onOutput: () => {}, onChange: () => {} });
  const start = () => { sessions.start(dir, 'antigravity', file, { resume: false, auto: false }); return sessions.of(dir, 'antigravity')!; };
  const one = start(), two = start();
  await vi.waitFor(() => expect(two.output).toContain(two.token), 8000);
  const client = (id: string, chat?: string) => ({ id, platform: 'antigravity', ...(chat && { chat }) });
  // The second chat is the first to write; a chat of another window belongs to none.
  sessions.meet(dir, [client('x', 'elsewhere'), client('b', two.token)], [{ job: 'j1', client: 'b', channel: 'Nutmeg & Nest' }, { job: 'j0', client: 'x', channel: 'Other' }]);
  expect([one.client, one.channel, two.client, two.channel]).toEqual([null, null, 'b', 'Nutmeg & Nest']);
  const both = [client('b', two.token), client('a', one.token)];
  const works = [{ job: 'j1', client: 'b', channel: 'Nutmeg & Nest' }, { job: 'j2', client: 'a', channel: 'Margin' }];
  sessions.meet(dir, both, works);
  expect([one.channel, two.channel]).toEqual(['Margin', 'Nutmeg & Nest']);
  // A command that names another channel counts until the next job.
  sessions.setChannel(one.id, 'Tallow');
  sessions.meet(dir, both, works);
  expect(one.channel).toBe('Tallow');
  sessions.meet(dir, both, [...works, { job: 'j3', client: 'a', channel: 'Margin' }]);
  expect(one.channel).toBe('Margin');
  await sessions.end();
}, 20_000);

it('says that a chat needs the user only while the tool says so', () => {
  const title = (text: string) => `\x1b]0;${text}\x07`;
  expect(asksIn('1m timer running')).toBeNull();
  expect(asksIn(title('⚑ 1 needs you · Antigravity CLI · Move a file'))).toBe(true);
  expect(asksIn(title('⚑ 1 needs you · Antigravity CLI') + 'text' + title('Antigravity CLI · Move a file'))).toBe(false);
  expect(asksIn('\x1b]0;⚑ 1 nee')).toBeNull();
  expect(asksIn(title('Antigravity CLI · what the user needs you to do'))).toBe(false);
});

it('reads what Claude Code reports about itself', () => {
  const status = new ProgramStatus();
  const after = (...data: string[]) => { for (const part of data) status.read(part); return status.blocked; };
  expect(status.read('text\x1b]7501;?\x07')).toEqual({ asked: true });
  expect(status.read('more')).toEqual({ asked: false });
  expect(after('\x1b]7501;state=working\x07')).toBe(false);
  expect(after('a\x1b', ']7501;state=blo', 'cked:kind=permission\x1b', '\\b')).toBe(true);
  expect(after('text without a report', '\x1b]7501;state=unknown\x07', '\x1b]7501;state=idle:id=a b\x07')).toBe(true);
  // One of its helpers waits while the chat itself goes on.
  expect(after('\x1b]7501;state=blocked:id=team/one\x07\x1b]7501;state=working\x07')).toBe(true);
  expect(after('\x1b]7501;state=clear:id=team\x07')).toBe(false);
  expect(after('\x1b]7501;state=blocked\x07', '\x1b]7501;state=clear\x07')).toBe(false);
});

it('tells written text from keys and the answers of the terminal', () => {
  expect(['a', 'ş', '\x1b[200~selam\x1b[201~', '\x1b[Ax'].map(isText)).toEqual([true, true, true, true]);
  expect(['\r', ' ', '\x1b', '\x1b[A', '\x1bOB', '\x1b[?1;2c', '\x1b[12;40R', '\x1b]11;rgb:1010/2020/3030\x1b\\', '\x1bP>|xterm.js\x1b\\'].map(isText)).toEqual(Array(9).fill(false));
});

it.runIf(process.platform === 'win32')('names a chat after the open channel until its first message', async () => {
  const file = write('agy.cmd', '@echo off\r\n:again\r\nset /p rest=\r\ngoto again\r\n');
  const sessions = new ChatSessions({ onOutput: () => {}, onChange: () => {} });
  const start = (channel: string | null, own = false) => { sessions.start(dir, 'antigravity', file, { resume: false, auto: false }, [], channel, own); return sessions.of(dir, 'antigravity')!; };
  const one = start('Margin'), two = start(null);
  expect([one.channel, two.channel]).toEqual(['Margin', null]);
  // Enter alone answers a question of the tool; it is no message.
  sessions.input(one.id, '\r');
  sessions.follow(dir, 'Tallow');
  sessions.show(one.id);
  sessions.follow(dir, 'Hadalscope'); sessions.follow('elsewhere', 'Other');
  expect([one.channel, two.channel]).toEqual(['Hadalscope', 'Tallow']);
  sessions.input(one.id, 'selam'); sessions.input(one.id, '\r');
  sessions.follow(dir, 'Nutmeg & Nest');
  expect([one.channel, two.channel]).toEqual(['Hadalscope', 'Tallow']);
  // Without a channel it stays so after its first message, until a job gives it one.
  const none = start(null);
  sessions.follow(dir, 'Tallow'); sessions.follow(dir, null);
  sessions.input(none.id, 'yeni profil'); sessions.input(none.id, '\r');
  sessions.follow(dir, 'Tallow');
  expect(none.channel).toBe(null);
  sessions.meet(dir, [{ id: 'n', platform: 'antigravity', chat: none.token }], [{ job: 'j0', client: 'n', channel: 'Coffee' }]);
  expect(none.channel).toBe('Coffee');
  // One begun on a channel's card is for that channel.
  const card = start('Ground Why', true);
  sessions.follow(dir, 'Tallow');
  expect([card.channel, card.own, one.own]).toEqual(['Ground Why', true, false]);
  // A job for another channel corrects it.
  sessions.meet(dir, [{ id: 'a', platform: 'antigravity', chat: one.token }], [{ job: 'j1', client: 'a', channel: 'Margin' }]);
  sessions.follow(dir, 'Tallow');
  expect(one.channel).toBe('Margin');
  await sessions.end();
}, 20_000);
