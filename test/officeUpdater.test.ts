import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, test } from 'vitest';
import { bringUpdateScript } from '../src/main/officeUpdater';

const script = 'scripts/update.mjs';
const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

/** An office that is one version behind. */
function office() {
  const root = mkdtempSync(path.join(tmpdir(), 'office-'));
  const official = path.join(root, 'official');
  const mine = path.join(root, 'mine');
  mkdirSync(path.join(official, 'scripts'), { recursive: true });
  git(official, 'init', '-q', '-b', 'main');
  writeFileSync(path.join(official, script), 'old');
  writeFileSync(path.join(official, 'other.mjs'), 'old');
  git(official, 'add', '-A');
  git(official, 'commit', '-qm', 'one');
  git(root, 'clone', '-q', official, mine);
  writeFileSync(path.join(official, script), 'new');
  writeFileSync(path.join(official, 'other.mjs'), 'new');
  git(official, 'commit', '-qam', 'two');
  return mine;
}
const read = (folder: string, file: string) => readFileSync(path.join(folder, file), 'utf8');

test('only the update script of the new version is brought', async () => {
  const mine = office();
  expect(await bringUpdateScript(mine)).toBe(true);
  expect(read(mine, script)).toBe('new');
  expect(read(mine, 'other.mjs')).toBe('old');
});
test('an update script the user changed stays', async () => {
  const mine = office();
  writeFileSync(path.join(mine, script), 'mine');
  expect(await bringUpdateScript(mine)).toBe(false);
  expect(read(mine, script)).toBe('mine');
});
