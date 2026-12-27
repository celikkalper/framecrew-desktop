import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ChatSessions } from '../src/main/chatSessions';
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
  await sessions.start(dir, 'claude', file, { resume: true, auto: false });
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
  await sessions.start(dir, 'claude', file, { resume: false, auto: false });
  const { id } = sessions.of(dir, 'claude')!;
  await vi.waitFor(() => { sessions.resize(id, 90, 30); expect(sessions.running()).toHaveLength(0); }, { timeout: 8000, interval: 20 });
}, 20_000);
