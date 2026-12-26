import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { downloadProgress, packageProgress } from '../src/main/installProgress';

let dir: string;
const write = (name: string, text = '{}') => { const file = path.join(dir, name); mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text); };
beforeEach(() => { dir = mkdtempSync(path.join(tmpdir(), 'progress ş-')); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));

it('reads the download from the lines of git', () => {
  expect(downloadProgress("Cloning into 'x'...")).toBeNull();
  expect(downloadProgress('remote: Compressing objects:  95% (142/149)')).toBeNull();
  expect(downloadProgress('Receiving objects:   0% (1/1800)')).toEqual({ step: 'download', percent: 0 });
  expect(downloadProgress('Receiving objects:  50% (900/1800), 3 MiB | 1 MiB/s')).toEqual({ step: 'download', percent: 2 });
  expect(downloadProgress('Resolving deltas: 100% (1119/1119), done.')).toEqual({ step: 'download', percent: 5 });
});

it('counts the packages of this computer as they arrive and never goes back', () => {
  const other = process.platform === 'win32' ? 'linux' : 'win32';
  const lock = JSON.stringify({ packages: { '': {}, 'node_modules/a': {}, 'node_modules/b': { os: [`!${other}`] }, 'node_modules/c': { os: [other] }, 'node_modules/d': { link: true } } });
  for (const app of ['web', 'server', 'render']) write(`apps/${app}/package-lock.json`, lock);
  let time = 0;
  const now = packageProgress(dir, () => time);
  expect(now()).toEqual({ step: 'web', percent: 5 });
  write('apps/web/node_modules/a/package.json');
  expect(now()).toEqual({ step: 'web', percent: 14 });
  // npm may move a package while it works.
  rmSync(path.join(dir, 'apps/web/node_modules/a'), { recursive: true });
  expect(now()).toEqual({ step: 'web', percent: 14 });
  time = 40_000; now(); time = 80_000;
  const waiting = now().percent;
  expect(waiting).toBeGreaterThan(14);
  time = 10_000_000;
  expect(now()).toEqual({ step: 'web', percent: 35 });
  write('apps/web/node_modules/.package-lock.json');
  expect(now()).toEqual({ step: 'server', percent: 37 });
  write('apps/server/node_modules/.package-lock.json'); write('apps/render/node_modules/.package-lock.json');
  expect(now()).toEqual({ step: 'styles', percent: 66 });
  write('apps/render/packs/explainer-video/package.json');
  expect(now()).toEqual({ step: 'styles', percent: 77 });
  write('workspace/.office/ports.json');
  expect(now()).toEqual({ step: 'open', percent: 95 });
});
