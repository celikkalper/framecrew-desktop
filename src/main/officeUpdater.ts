import { readFileSync } from 'node:fs';
import path from 'node:path';
import { runCommand, runNpm } from './command';
import { startEnvironment } from './officeProcess';

/** The oldest office this app was tried with. */
export const oldestOffice = '1.23.1';

/** Is version `a` older than `b`? Anything but x.y.z is never older. */
export function isOlder(a: string | null, b: string): boolean {
  const parts = (value: string | null) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(value ?? '')?.slice(1).map(Number);
  const [x, y] = [parts(a), parts(b)];
  if (!x || !y) return false;
  const at = x.findIndex((number, index) => number !== y[index]);
  return at >= 0 && x[at]! < y[at]!;
}

export function versionOf(folder: string): string | null {
  try { return (JSON.parse(readFileSync(path.join(folder, 'package.json'), 'utf8')) as { version?: string }).version ?? null; } catch { return null; }
}

/** The newest published office (or app), or null when GitHub cannot be asked. */
export async function latestVersion(of: 'framecrew' | 'framecrew-desktop' = 'framecrew', ask: typeof fetch = fetch): Promise<string | null> {
  try {
    const response = await ask(`https://api.github.com/repos/celikkalper/${of}/releases/latest`, { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const { tag_name: tag } = await response.json() as { tag_name?: string };
    return /^v?(\d+\.\d+\.\d+)$/.exec(tag ?? '')?.[1] ?? null;
  } catch { return null; }
}

/** The newest version of this app that has the file for this Mac: these are not made for every version. Null when GitHub cannot be asked. */
export async function latestForMac(ask: typeof fetch = fetch, arch: string = process.arch): Promise<string | null> {
  try {
    const response = await ask('https://api.github.com/repos/celikkalper/framecrew-desktop/releases?per_page=50', { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const releases = await response.json() as { tag_name: string; draft: boolean; prerelease: boolean; assets: { name: string }[] }[];
    const versions = releases.filter((release) => !release.draft && !release.prerelease && release.assets.some(({ name }) => name.endsWith(`-mac-${arch}.dmg`)))
      .map((release) => /^v?(\d+\.\d+\.\d+)$/.exec(release.tag_name)?.[1]).filter((version) => version !== undefined);
    return versions.reduce<string | null>((newest, version) => (!newest || isOlder(newest, version) ? version : newest), null);
  } catch { return null; }
}

/** The video that renders in this folder now. The render keeps this file as long as it runs. */
export function renderingIn(folder: string): string | null {
  try {
    const { pid, video } = JSON.parse(readFileSync(path.join(folder, 'apps', 'render', '.cache', 'render.lock'), 'utf8')) as { pid: number; video?: string };
    try { process.kill(pid, 0); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EPERM') return null; }
    return video ?? 'video';
  } catch { return null; }
}

/** What the update said to the user, without the chatter of npm and the address: the office opens in this app. */
export const withoutChatter = (output: string) => output.split(/\r?\n/).map((line) => line.trimEnd())
  .filter((line) => line.trim() && !/^Updating files: |DeprecationWarning|node --trace-/.test(line) && !/127\.0\.0\.1|npm audit|To address |\d+ \w+ severity/.test(line) && !/^(> |npm |added |removed |changed |up to date|found \d|audited |\d+ packages |\s*run `npm)/i.test(line)).slice(-40).join('\n');

const updateScript = 'scripts/update.mjs';

/**
 * Brings the newest update script into the office before it runs: an old one stops at a conflict and could never be mended by an
 * update. A script the user changed stays as it is, and without a connection the office's own script says so.
 */
export async function bringUpdateScript(folder: string): Promise<boolean> {
  const git = (...args: string[]) => runCommand('git', args, { cwd: folder });
  const own = await git('status', '--porcelain', '--', updateScript);
  if (own.code !== 0 || own.output.trim()) return false;
  if ((await git('fetch', '--quiet', 'origin')).code !== 0) return false;
  return (await git('checkout', 'origin/main', '--', updateScript)).code === 0;
}

/**
 * The office's own update: it stops when a video renders, keeps the user's changes, and saves those that do not fit the new
 * version in a backup folder. It also reopens the office, for which the browser is kept closed as at every start.
 */
export async function updateOffice(folder: string, onLine: (line: string) => void): Promise<{ ok: boolean; report: string }> {
  await bringUpdateScript(folder);
  const { code, output } = await runNpm('npm run update', { cwd: folder, env: startEnvironment(process.env), onLine });
  const report = withoutChatter(output);
  // Before 1.27.0 the update ended by asking for a step in the chat, which the new version has done by itself.
  const done = !isOlder(versionOf(folder), '1.27.0');
  return { ok: code === 0, report: done ? report.replace(/^(Son adım|Last step): .*$/m, '').trim() : report };
}
