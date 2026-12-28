import { existsSync, readFileSync, realpathSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { lastLines, runCommand } from './command';
import type { Snapshot } from './officeEvents';
import type { Lang } from '../shared/strings';

export interface Ports { server: number; web: number }
export interface RunningOffice { ports: Ports; version: string | null }
export type StartResult = { ok: true; office: RunningOffice; wasOpen: boolean } | { ok: false; problem: 'noNode' | 'failed'; details: string };

const defaultPorts: Ports = { server: 5174, web: 5173 };
const isPort = (value: unknown): value is number => Number.isInteger(value) && Number(value) > 1023 && Number(value) < 65536;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export const logFile = (folder: string) => path.join(folder, 'workspace', '.office', 'office.log');

export function isOfficeFolder(folder: string): boolean {
  try {
    const { name } = JSON.parse(readFileSync(path.join(folder, 'package.json'), 'utf8')) as { name?: string };
    return name === 'framecrew' && existsSync(path.join(folder, 'scripts', 'ensure-office.mjs'));
  } catch { return false; }
}

/** The addresses this folder's office uses. Read every time: the office picks others when they are taken. */
export function readPorts(folder: string): Ports {
  try {
    const { server, web } = JSON.parse(readFileSync(path.join(folder, 'workspace', '.office', 'ports.json'), 'utf8')) as Partial<Ports>;
    if (isPort(server) && isPort(web)) return { server, web };
  } catch { /* never opened yet */ }
  return defaultPorts;
}

export function samePath(a: string, b: string): boolean {
  const real = (value: string) => { try { return realpathSync.native(value); } catch { return path.resolve(value); } };
  return process.platform === 'win32' ? real(a).toLowerCase() === real(b).toLowerCase() : real(a) === real(b);
}

export const ask = (url: string, init: RequestInit = {}) => fetch(url, { signal: AbortSignal.timeout(3000), ...init });

/** This folder's office, or null when it is closed, not ready, or another folder's office answers on the address. */
export async function findOffice(folder: string): Promise<RunningOffice | null> {
  const ports = readPorts(folder);
  try {
    const health = await (await ask(`http://127.0.0.1:${ports.server}/health`)).json() as { root?: string; version?: string };
    if (!health.root || !samePath(health.root, folder)) return null;
    if (!(await ask(`http://127.0.0.1:${ports.web}/`)).ok) return null;
    return { ports, version: health.version ?? null };
  } catch { return null; }
}

/**
 * The office opens a browser on a cold start; the app shows it in its own window instead. BROWSER=none tells Vite so.
 * On Windows the office normally hands its start to Windows, which loses these settings; it does not when CHANNEL_OFFICE_SECRETS
 * is given, so its usual value is passed on. Can go once `npm run office -- --no-browser` exists in every supported office.
 */
export const startEnvironment = (env: NodeJS.ProcessEnv): NodeJS.ProcessEnv => ({
  ...env, BROWSER: 'none', CHANNEL_OFFICE_SECRETS: env.CHANNEL_OFFICE_SECRETS || path.join(os.homedir(), '.channel-office'),
});

function endOfLog(folder: string): string {
  try { return lastLines(readFileSync(logFile(folder), 'utf8'), 20); } catch { return ''; }
}

/** Opens the office with its own start command, which never opens a second one. It lives on when the app ends. */
export async function startOffice(folder: string, onProgress: (line: string) => void = () => {}): Promise<StartResult> {
  const open = await findOffice(folder);
  if (open) return { ok: true, office: open, wasOpen: true };
  const { code, output } = await runCommand('node', [path.join(folder, 'scripts', 'ensure-office.mjs'), '--no-browser'], { cwd: folder, env: startEnvironment(process.env), onLine: onProgress });
  if (code === 'missing') return { ok: false, problem: 'noNode', details: '' };
  if (code === 0) {
    // On a slow computer the command gives up waiting a little before the screen is ready.
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const office = await findOffice(folder);
      if (office) return { ok: true, office, wasOpen: false };
      await sleep(1000);
    }
  }
  return { ok: false, problem: 'failed', details: [lastLines(output, 12), endOfLog(folder)].filter(Boolean).join('\n\n') };
}

export const readSnapshot = async ({ server }: Ports) => await (await ask(`http://127.0.0.1:${server}/events`)).json() as Snapshot;

/** The language chosen in the office, so the app speaks the same one. */
export async function readLanguage({ server }: Ports): Promise<unknown> {
  try { return ((await (await ask(`http://127.0.0.1:${server}/config`)).json()) as { language?: unknown }).language; } catch { return null; }
}

/** Saved the way the office's own switch does it, but also while its page is still loading. */
export async function saveLanguage({ server }: Ports, language: Lang): Promise<void> {
  try { await ask(`http://127.0.0.1:${server}/config`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ language }) }); } catch { /* the office is closing */ }
}

/** Closes the office. 'busy': several chats work in it and `force` was not given. */
export async function closeOffice({ server }: Ports, force: boolean): Promise<'closed' | 'busy' | 'failed'> {
  try {
    const { ok, status } = await ask(`http://127.0.0.1:${server}/shutdown${force ? '?force=1' : ''}`, { method: 'POST' });
    return ok ? 'closed' : status === 409 ? 'busy' : 'failed';
  } catch { return 'failed'; }
}

/**
 * Closes the office although chats work in it, and waits until it is gone. The office's own update refuses to do that
 * when there are several, also after the user said to update anyway.
 */
export async function closeForUpdate(ports: Ports, settle = 2000): Promise<void> {
  if (await closeOffice(ports, true) !== 'closed') return;
  const answers = () => ask(`http://127.0.0.1:${ports.server}/health`).then(() => true, () => false);
  for (let attempt = 0; attempt < 20 && await answers(); attempt += 1) await sleep(250);
  await sleep(settle); // the screen's process lets go of its files a moment later
}
