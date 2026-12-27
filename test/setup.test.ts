import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { nameOf } from '../src/main/officeConnection';
import { downloadOffice, placeFor } from '../src/main/officeInstaller';
import { isOlder, renderingIn, updateOffice, versionOf, withoutChatter } from '../src/main/officeUpdater';
import { joinPaths, nodeIsEnough, pathIn, versionIn } from '../src/main/requirements';

let dir: string;
const write = (name: string, text: string) => { const file = path.join(dir, name); mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text); };
beforeEach(() => { dir = mkdtempSync(path.join(tmpdir(), 'setup ş-')); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('requirements', () => {
  it('reads versions and asks for Node.js 22', () => {
    expect(versionIn('v22.12.0\n')).toBe('22.12.0');
    expect(versionIn('git version 2.56.1.windows.2')).toBe('2.56.1');
    expect(versionIn('not recognized')).toBeNull();
    expect([nodeIsEnough('22.0.0'), nodeIsEnough('26.15.0'), nodeIsEnough('20.19.0'), nodeIsEnough(null)]).toEqual([true, true, false, false]);
  });
  it('adds only new places to the search path', () => {
    expect(joinPaths('C:\\A;C:\\B\\', 'c:\\b;C:\\C;;')).toBe('C:\\A;C:\\B\\;C:\\C');
  });
});

it('finds the search path in what a login shell prints', () => {
  expect(pathIn('Welcome\n__framecrew_path__\n/opt/homebrew/bin:/usr/bin\n__framecrew_path__\nbye')).toBe('/opt/homebrew/bin:/usr/bin');
  expect(pathIn('')).toBe('');
});

describe('a new office', () => {
  it('goes into an empty folder or into a new one beside other files', () => {
    expect(placeFor(dir)).toBe(dir);
    write('notes.txt', '');
    expect(placeFor(dir)).toBe(path.join(dir, 'framecrew'));
    write('framecrew/package.json', '{}');
    expect(placeFor(dir)).toBeNull();
  });
  it('is the main branch, with a remote it can be updated from', async () => {
    const source = path.join(dir, 'source');
    const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@localhost', ...args], { cwd: source, encoding: 'utf8' }).trim();
    write('source/package.json', '{"name":"framecrew"}');
    git('init', '--quiet', '--initial-branch=main'); git('add', '.'); git('commit', '--quiet', '-m', 'one');
    const target = path.join(dir, 'my office');
    expect(await downloadOffice(target, () => {}, source)).toEqual({ ok: true, details: '' });
    expect(existsSync(path.join(target, 'package.json'))).toBe(true);
    expect(execFileSync('git', ['rev-parse', '--abbrev-ref', '@{upstream}'], { cwd: target, encoding: 'utf8' }).trim()).toBe('origin/main');
  });
  it('says why it could not be downloaded', async () => {
    const { ok, details } = await downloadOffice(path.join(dir, 'x'), () => {}, path.join(dir, 'missing'));
    expect([ok, details.includes('missing')]).toEqual([false, true]);
  });
});

describe('updating the office', () => {
  it('compares versions', () => {
    expect([isOlder('1.22.9', '1.23.1'), isOlder('1.23.1', '1.23.1'), isOlder('2.0.0', '1.23.1'), isOlder(null, '1.23.1')]).toEqual([true, false, false, false]);
  });
  it('sees a render that is alive, not one that was cut off', () => {
    expect(renderingIn(dir)).toBeNull();
    write('apps/render/.cache/render.lock', JSON.stringify({ pid: process.pid, video: 'bread' }));
    expect(renderingIn(dir)).toBe('bread');
    write('apps/render/.cache/render.lock', JSON.stringify({ pid: 2 ** 22 + 1, video: 'bread' }));
    expect(renderingIn(dir)).toBeNull();
  });
  it('passes on what the update said, without the lines of npm', async () => {
    write('package.json', JSON.stringify({ name: 'framecrew', version: '1.0.0', scripts: { update: 'node update.js' } }));
    write('update.js', "console.log('You changed these files:\\n  - apps/render/x.ts\\nadded 3 packages in 1s\\nbrowser ' + process.env.BROWSER); process.exit(1)");
    expect(versionOf(dir)).toBe('1.0.0');
    expect(await updateOffice(dir, () => {})).toEqual({ ok: false, report: 'You changed these files:\n  - apps/render/x.ts\nbrowser none' });
    expect(withoutChatter('> framecrew@1 update\n\nnpm warn x\n3 moderate severity vulnerabilities\nTo address all issues, run:\n  npm audit fix\nOpen: http://127.0.0.1:5183\nUpdated: v1 -> v2')).toBe('Updated: v1 -> v2');
    expect(withoutChatter('Updating files: 100% (3/3), done.\nUpdated: v1 -> v2')).toBe('Updated: v1 -> v2');
  });
  it('leaves out the last step in the chat when the new version did it', async () => {
    const updateTo = async (version: string) => {
      write('package.json', JSON.stringify({ name: 'framecrew', version, scripts: { update: 'node update.js' } }));
      write('update.js', "console.log('Updated\\nLast step: write \"Update office\" in the chat')");
      return (await updateOffice(dir, () => {})).report;
    };
    expect(await updateTo('1.26.1')).toBe('Updated\nLast step: write "Update office" in the chat');
    expect(await updateTo('1.27.0')).toBe('Updated');
  });
});

it('names an office after its tool and folder', () => {
  expect(nameOf(dir)).toBe(path.basename(dir));
  write('workspace/office.config.json', '{"platform":"antigravity"}');
  expect(nameOf(dir)).toBe(`Antigravity · ${path.basename(dir)}`);
});
