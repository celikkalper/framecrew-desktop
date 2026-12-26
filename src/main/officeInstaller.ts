import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { lastLines, runCommand } from './command';

const repository = 'https://github.com/celikkalper/framecrew.git';

/** Where the office goes when the user picks this folder: into it when it is empty, else into a new folder in it. Null when there is no free place. */
export function placeFor(chosen: string): string | null {
  const empty = (folder: string) => !existsSync(folder) || readdirSync(folder).length === 0;
  if (empty(chosen)) return chosen;
  const inside = path.join(chosen, 'framecrew');
  return empty(inside) ? inside : null;
}

/** Without packages the first start installs them, which takes minutes instead of seconds. npm writes this list last, so an installation that was cut off counts as none. */
export const hasPackages = (folder: string) => ['web', 'server', 'render'].every((part) => existsSync(path.join(folder, 'apps', part, 'node_modules', '.package-lock.json')));

/** Downloads the office. Its packages are installed by its own start command, the first time it opens. */
export async function downloadOffice(folder: string, onLine: (line: string) => void, source = repository): Promise<{ ok: boolean; details: string }> {
  // The main branch, not a release: the office's own update follows origin/main.
  const { code, output } = await runCommand('git', ['clone', '--progress', '--branch', 'main', '--', source, folder], { onLine });
  return { ok: code === 0, details: code === 0 ? '' : lastLines(output, 12) };
}
