import type { Requirements } from '../shared/appState';
import { runCommand } from './command';

const oldestNode = 22;

export const downloadPages = { getNode: 'https://nodejs.org/en/download', getGit: 'https://git-scm.com/downloads/win' };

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

/** A program installed while the app runs is found only through the path Windows has saved since. */
export async function refreshPath() {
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
  const [node, git] = await Promise.all([version('node'), version('git')]);
  return { node: { ok: nodeIsEnough(node), version: node }, git: { ok: git !== null, version: git } };
}

export async function checkRequirements(): Promise<Requirements> {
  const found = await look();
  if (found.node.ok && found.git.ok) return found;
  await refreshPath();
  return look();
}
