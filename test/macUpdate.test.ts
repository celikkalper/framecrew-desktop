import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { download, latestForMac, MacUpdate, ownBundle, type MacFile } from '../src/main/macUpdate';

let dir: string;
beforeEach(() => { dir = mkdtempSync(path.join(tmpdir(), 'framecrew-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

const sum = 'a'.repeat(64);
const from = 'https://github.com/celikkalper/framecrew-desktop/releases/download/';
const release = (tag_name: string, name: string, more: { draft?: boolean; digest?: string | null; url?: string } = {}) => ({
  tag_name, draft: more.draft ?? false, prerelease: false,
  assets: [{ name, size: 5, digest: more.digest === undefined ? `sha256:${sum}` : more.digest, browser_download_url: more.url ?? `${from}${tag_name}/${name}` }],
});
const says = (body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body)));

it('a Mac hears only of a version that has files for it', async () => {
  const releases = [release('v0.9.0', 'a-mac-x64.dmg', { draft: true }), release('v0.8.0', 'a.exe'), release('v0.7.2', 'a-mac-arm64.dmg'), release('v0.7.1', 'a-mac-x64.dmg'), release('v0.7.0', 'a-mac-x64.dmg')];
  expect(await latestForMac(says(releases), 'x64')).toEqual({ version: '0.7.1', url: `${from}v0.7.1/a-mac-x64.dmg`, size: 5, sha256: sum });
  expect(await latestForMac(says([release('v0.8.0', 'a.exe'), release('v0.7.2', 'a-mac-arm64.dmg')]), 'x64')).toBeNull();
});

it('a file without a checksum or from another place is not installed by the app', async () => {
  const file = async (more: Parameters<typeof release>[2]) => (await latestForMac(says([release('v0.9.0', 'a-mac-x64.dmg', more)]), 'x64'))!;
  const update = new MacUpdate(dir, '/Applications/FrameCrew Desktop.app', '15.0');
  expect(update.can(await file({}))).toBe(true);
  expect(update.can(await file({ digest: null }))).toBe(false);
  expect(update.can(await file({ url: 'https://example.com/a-mac-x64.dmg' }))).toBe(false);
  expect(new MacUpdate(dir, null, '15.0').can(await file({}))).toBe(false);
  writeFileSync(path.join(dir, 'failed'), '0.9.0');
  expect(update.can(await file({}))).toBe(false);
  expect(update.can({ ...await file({}), version: '0.9.1' })).toBe(true);
});

it('an app that runs from the disk image or was never moved is not replaced', () => {
  for (const program of ['/Volumes/FrameCrew/FrameCrew Desktop.app/Contents/MacOS/FrameCrew Desktop', '/private/var/folders/x/AppTranslocation/y/d/FrameCrew Desktop.app/Contents/MacOS/FrameCrew Desktop', 'C:/x/electron.exe']) expect(ownBundle(program)).toBeNull();
});

it('takes only exactly the listed file', async () => {
  const body = 'the new app';
  const file: MacFile = { version: '0.9.0', url: 'x', size: body.length, sha256: createHash('sha256').update(body).digest('hex') };
  const to = path.join(dir, 'a.dmg');
  const ask = (text: string, status = 200) => () => Promise.resolve(new Response(text, { status }));
  const percents: number[] = [];
  await download(file, to, (percent) => percents.push(percent), ask(body));
  expect(readFileSync(to, 'utf8')).toBe(body);
  expect(percents).toEqual([100]);
  for (const wrong of [ask('the old app'), ask('the'), ask(`${body} and more`), ask(body, 404)]) await expect(download(file, to, () => {}, wrong)).rejects.toThrow();
});

describe.runIf(process.platform === 'darwin')('on a Mac', () => {
  const bundle = (place: string, version: string, id = 'com.celikkalper.framecrew-desktop', system = '12.0') => {
    mkdirSync(path.join(place, 'Contents', 'MacOS'), { recursive: true });
    const values = { CFBundleIdentifier: id, CFBundleShortVersionString: version, CFBundleExecutable: 'run', CFBundlePackageType: 'APPL', LSMinimumSystemVersion: system };
    writeFileSync(path.join(place, 'Contents', 'Info.plist'), `<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict>${Object.entries(values).map(([key, value]) => `<key>${key}</key><string>${value}</string>`).join('')}</dict></plist>`);
    writeFileSync(path.join(place, 'Contents', 'MacOS', 'run'), '#!/bin/sh\n', { mode: 0o755 });
    execFileSync('codesign', ['--force', '--sign', '-', place], { stdio: 'ignore' });
    return place;
  };
  const versionAt = (place: string) => execFileSync('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', '-o', '-', path.join(place, 'Contents', 'Info.plist')], { encoding: 'utf8' }).trim();
  /** A disk image like that of a release, behind the address the updater asks. */
  const offer = (version: string, id?: string, system?: string): MacFile => {
    const source = path.join(dir, 'source');
    rmSync(source, { recursive: true, force: true });
    bundle(path.join(source, 'FrameCrew Desktop.app'), version, id, system);
    const image = path.join(dir, 'offer.dmg');
    execFileSync('hdiutil', ['create', '-ov', '-srcfolder', source, '-volname', 'FrameCrew', image], { stdio: 'ignore' });
    const data = readFileSync(image);
    vi.stubGlobal('fetch', () => Promise.resolve(new Response(new Uint8Array(data))));
    return { version, url: 'x', size: data.length, sha256: createHash('sha256').update(data).digest('hex') };
  };
  const ended = () => Number(execFileSync('/bin/sh', ['-c', 'echo $$'], { encoding: 'utf8' }));
  let own: string;
  let folder: string;
  beforeEach(() => { own = bundle(path.join(dir, 'my apps', 'FrameCrew Desktop.app'), '0.8.0'); folder = path.join(dir, 'update'); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('puts the new version in the place of the old one once the app has ended', async () => {
    const update = new MacUpdate(folder, own, '15.0');
    await update.prepare(offer('0.9.0'), () => {});
    expect(versionAt(own)).toBe('0.8.0');
    expect(existsSync(path.join(folder, 'update.dmg'))).toBe(false);
    update.replace(false, ended());
    await vi.waitFor(() => { expect(versionAt(own)).toBe('0.9.0'); expect(existsSync(path.join(folder, 'old.app'))).toBe(false); }, 10_000);
    execFileSync('codesign', ['--verify', '--deep', '--strict', own]);
    expect(existsSync(path.join(folder, 'failed'))).toBe(false);
  }, 60_000);

  it('brings the old version back when the new one is broken, and does not try it again', async () => {
    const update = new MacUpdate(folder, own, '15.0');
    const file = offer('0.9.0');
    await update.prepare(file, () => {});
    writeFileSync(path.join(folder, 'FrameCrew Desktop.app', 'Contents', 'MacOS', 'run'), 'broken');
    update.replace(false, ended());
    await vi.waitFor(() => expect(existsSync(path.join(folder, 'failed'))).toBe(true), 10_000);
    expect(versionAt(own)).toBe('0.8.0');
    execFileSync('codesign', ['--verify', '--deep', '--strict', own]);
    expect(update.can(file)).toBe(false);
  }, 60_000);

  it('refuses another app, another version and one that needs a newer macOS', async () => {
    for (const file of [() => offer('0.9.0', 'com.example.other'), () => ({ ...offer('0.8.5'), version: '0.9.0' }), () => offer('0.9.0', undefined, '99.0')]) {
      const update = new MacUpdate(folder, own, '15.0');
      const offered = file();
      await expect(update.prepare(offered, () => {})).rejects.toThrow();
      expect(existsSync(path.join(folder, 'FrameCrew Desktop.app'))).toBe(false);
      expect(update.can(offered)).toBe(false);
      rmSync(folder, { recursive: true, force: true });
    }
    expect(versionAt(own)).toBe('0.8.0');
  }, 90_000);
});
