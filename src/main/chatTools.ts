import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ChatTool, ChatToolState } from '../shared/chat';
import { runCommand } from './command';
import { mac } from './platform';

/** Homebrew and npm on a Mac. */
const macPlaces = mac ? ['/opt/homebrew/bin', '/usr/local/bin'] : [];
/** Where the tools' own installers put them, in case the search path is older than the installation. */
const programs: Record<ChatTool, { name: string; places: (env: NodeJS.ProcessEnv) => (string | undefined)[] }> = {
  claude: { name: 'claude', places: (env) => [path.join(os.homedir(), '.local', 'bin'), env.APPDATA && path.join(env.APPDATA, 'npm'), ...macPlaces] },
  antigravity: { name: 'agy', places: (env) => [env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'agy', 'bin'), path.join(os.homedir(), '.local', 'bin'), ...macPlaces] },
};
export const toolPages: Record<ChatTool, string> = { claude: 'https://code.claude.com/docs/en/setup', antigravity: 'https://antigravity.google/docs/install/?tab=cli' };

export function findTool(tool: ChatTool, env: NodeJS.ProcessEnv = process.env): string | null {
  const { name, places } = programs[tool];
  const windows = process.platform === 'win32';
  const folders = [...(env.PATH ?? env.Path ?? '').split(path.delimiter), ...places(env)].filter((folder): folder is string => !!folder && path.isAbsolute(folder));
  // A real program before a script, wherever it lies.
  for (const ending of windows ? ['.exe', '.cmd'] : ['']) {
    const file = folders.map((folder) => path.join(folder, name + ending)).find((candidate) => existsSync(candidate));
    if (file) return file;
  }
  return null;
}

/** The fixed command of a tool: a new chat, or the last one of this folder. `auto` is Claude Code's own mode that asks less; only Claude Code is started with it. */
export function launchOf(file: string, { resume, auto = false }: { resume: boolean; auto?: boolean }, env: NodeJS.ProcessEnv = process.env): { program: string; args: string[] | string } {
  const args = [...(resume ? ['--continue'] : []), ...(auto ? ['--permission-mode', 'auto'] : [])];
  if (!file.toLowerCase().endsWith('.cmd')) return { program: file, args };
  return { program: env.ComSpec ?? 'cmd.exe', args: `/d /s /c ""${file}"${args.map((arg) => ` ${arg}`).join('')}"` };
}

/** The user's own surroundings, without what only belongs to this app or to the Claude chat that may have started it. */
export function chatEnvironment(env: NodeJS.ProcessEnv): Record<string, string> {
  const foreign = (name: string) => name.startsWith('ELECTRON_') || (env.CLAUDECODE !== undefined && /^(CLAUDECODE|CLAUDE_CODE_.*|CLAUDE_AGENT_.*)$/.test(name));
  // An app opened from Finder has no language, and then a terminal program may not write ş, ğ and ı.
  return { ...(mac && { LANG: 'en_US.UTF-8' }), ...Object.fromEntries(Object.entries(env).filter((entry): entry is [string, string] => entry[1] !== undefined && !foreign(entry[0]))), COLORTERM: 'truecolor' };
}

export function setupOf(tool: ChatTool, folder: string): ChatToolState['setup'] {
  if (tool === 'claude') return existsSync(path.join(folder, '.claude', 'agents', 'scriptwriter.md')) ? 'done' : 'chat';
  try {
    const { mcpServers } = JSON.parse(readFileSync(path.join(folder, '.agents', 'mcp_config.json'), 'utf8')) as { mcpServers?: { office?: unknown } };
    if (mcpServers?.office && existsSync(path.join(folder, 'GEMINI.md'))) return 'done';
  } catch { /* not prepared yet */ }
  return 'command';
}

/** The office's own `npm run setup:antigravity`. */
export const prepareAntigravity = (folder: string) => runCommand('node', [path.join(folder, 'scripts', 'setup-target.mjs'), 'antigravity'], { cwd: folder });
