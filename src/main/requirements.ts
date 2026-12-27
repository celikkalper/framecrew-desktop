import { execFile } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import type { Requirements } from '../shared/appState';
import { runCommand } from './command';
import { mac } from './platform';

const oldestNode = 22;

export const downloadPages = { getNode: 'https://nodejs.org/en/download', getGit: `https://git-scm.com/downloads/${mac ? 'mac' : 'win'}` };

/** The number in "v22.1.0" or "git version 2.50.1.windows.1". */
export const versionIn = (output: string) => /(\d+\.\d+\.\d+)/.exec(output)?.[1] ?? null;
export const nodeIsEnough = (version: string | null) => Number(version?.split('.')[0] ?? 0) >= oldestNode;

/** Joins search paths without doubles, keeping the order. */
export function joinPaths(...paths: string[]): string {
  const seen = new Set<string>();
  return paths.flatMap((value) => value.split(';')).filter((entry) => {
    const key = entry.trim().replace(/\\+$/, '').toLowerCase();
    return key && !seen.has(key) && seen.add(key);
  }).join(';');
}

const mark = '__framecrew_path__';
/** The search path in what a login shell printed; its start files may have said something before and after. */
export const pathIn = (output: string) => output.split(mark)[1]?.trim() ?? '';

/** Apps opened from Finder do not get the search path of the terminal, so the user's own shell is asked for it. */
async function readShellPath() {
  const shell = process.env.SHELL && path.isAbsolute(process.env.SHELL) ? process.env.SHELL : '/bin/zsh';
  const output = await new Promise<string>((resolve) => {
    execFile(shell, ['-ilc', `echo ${mark}; /usr/bin/printenv PATH; echo ${mark}`], { timeout: 8000 }, (_error, stdout) => resolve(stdout)).stdin?.end();
  });
  const usual = ['/opt/homebrew/bin', '/usr/local/bin', path.join(os.homedir(), '.local', 'bin')];
  process.env.PATH = [...new Set([...pathIn(output).split(':'), ...(process.env.PATH ?? '').split(':'), ...usual])].filter(Boolean).join(':');
}

/** A program installed while the app runs is found only through the path Windows has saved since. */
export async function refreshPath() {
  if (mac) return readShellPath();
  if (process.platform !== 'win32') return;
  const { code, output } = await runCommand('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')"]);
  if (code === 0) process.env.PATH = joinPaths(process.env.PATH ?? '', output.trim());
}

async function look(): Promise<Requirements> {
  const version = async (program: 'node' | 'git') => {
    const { code, output } = await runCommand(program, ['--version']);
    return code === 0 ? versionIn(output) : null;
  };
  // Without Apple's developer tools the Mac's own git is only a stand-in that opens a window when it is called.
  const standIn = mac && (await runCommand('xcode-select', ['-p'])).code !== 0 && (await runCommand('which', ['git'])).output.trim() === '/usr/bin/git';
  const [node, git] = await Promise.all([version('node'), standIn ? null : version('git')]);
  return { node: { ok: nodeIsEnough(node), version: node }, git: { ok: git !== null, version: git } };
}

export async function checkRequirements(): Promise<Requirements> {
  const found = await look();
  if (found.node.ok && found.git.ok) return found;
  await refreshPath();
  return look();
}
