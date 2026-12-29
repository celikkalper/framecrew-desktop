import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { accessSync, constants, createWriteStream, existsSync, mkdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { runCommand } from './command';
import { isOlder } from './officeUpdater';

/** The file of a version for this Mac. Without the checksum, which GitHub makes itself, it is not installed by the app. */
export interface MacFile { version: string; url: string; size: number; sha256: string | null }

const releases = 'https://api.github.com/repos/celikkalper/framecrew-desktop/releases?per_page=50';
const downloads = 'https://github.com/celikkalper/framecrew-desktop/releases/download/';
const bundle = 'FrameCrew Desktop.app';
const bundleId = 'com.celikkalper.framecrew-desktop';

interface Asset { name: string; size: number; digest?: string | null; browser_download_url: string }

/** The newest version of this app that has the file for this Mac: these are not made for every version. Null when GitHub cannot be asked. */
export async function latestForMac(ask: typeof fetch = fetch, arch: string = process.arch): Promise<MacFile | null> {
  try {
    const response = await ask(releases, { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    let newest: MacFile | null = null;
    for (const release of await response.json() as { tag_name: string; draft: boolean; prerelease: boolean; assets: Asset[] }[]) {
      const version = /^v?(\d+\.\d+\.\d+)$/.exec(release.tag_name)?.[1];
      const file = release.assets.find(({ name }) => name.endsWith(`-mac-${arch}.dmg`));
      if (!version || !file || release.draft || release.prerelease || (newest && !isOlder(newest.version, version))) continue;
      const sha256 = file.browser_download_url.startsWith(downloads) ? /^sha256:([0-9a-f]{64})$/.exec(file.digest ?? '')?.[1] ?? null : null;
      newest = { version, url: file.browser_download_url, size: file.size, sha256 };
    }
    return newest;
  } catch { return null; }
}

/** The opened app when it can be replaced where it is. Not from the disk image, nor from the read-only place where a Mac opens an app that was never moved. */
export function ownBundle(program: string): string | null {
  const app = /^(.+\.app)\/Contents\/MacOS\/[^/]+$/.exec(program)?.[1];
  if (!app || app.startsWith('/Volumes/') || app.includes('/AppTranslocation/')) return null;
  try { for (const place of [path.posix.dirname(app), app]) accessSync(place, constants.W_OK); return app; } catch { return null; }
}

/** Downloads the file and refuses it unless it is exactly the one GitHub lists. */
export async function download({ url, size, sha256 }: MacFile, to: string, onPercent: (percent: number) => void, ask: typeof fetch = fetch) {
  const response = await ask(url);
  if (!response.ok || !response.body) throw new Error(`Download failed: ${response.status}`);
  const hash = createHash('sha256');
  let got = 0;
  let told = 0;
  await pipeline(Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]), new Transform({
    transform(chunk: Buffer, _encoding, done) {
      hash.update(chunk);
      got += chunk.length;
      const percent = Math.floor((got / size) * 100);
      if (percent > told && percent <= 100) onPercent(told = percent);
      done(got > size ? new Error('The file is larger than listed') : null, chunk);
    },
  }), createWriteStream(to));
  if (got !== size || hash.digest('hex') !== sha256) throw new Error('The downloaded file is not the listed one');
}

async function run(program: string, ...args: string[]) {
  const { code, output } = await runCommand(program, args);
  if (code !== 0) throw new Error(`${path.posix.basename(program)}: ${output.trim()}`);
  return output.trim();
}

const older = (a: string, b: string) => {
  const [x, y] = [a, b].map((value) => value.split('.').map(Number));
  for (let at = 0; at < 3; at += 1) if ((x![at] ?? 0) !== (y![at] ?? 0)) return (x![at] ?? 0) < (y![at] ?? 0);
  return false;
};

/** Is this really the wanted version of this app, whole, and does it run on this macOS? */
async function check(app: string, version: string, system: string) {
  const info = (key: string) => run('/usr/bin/plutil', '-extract', key, 'raw', '-o', '-', path.join(app, 'Contents', 'Info.plist'));
  await run('/usr/bin/codesign', '--verify', '--deep', '--strict', app);
  if (await info('CFBundleIdentifier') !== bundleId || await info('CFBundleShortVersionString') !== version) throw new Error('Not the wanted version of the app');
  if (older(system, await info('LSMinimumSystemVersion'))) throw new Error('This version needs a newer macOS');
}

/**
 * Runs after the app has ended, since it cannot replace itself while it is open. The old app is put aside first and comes back when anything
 * goes wrong; 'failed' then says which version not to try again. All values are arguments, none becomes part of the script.
 */
const replaceScript = `
pid="$1"; new="$2"; app="$3"; version="$4"; reopen="$5"
dir=$(dirname "$new"); old="$dir/old.app"
fail() { printf %s "$version" > "$dir/failed"; [ "$reopen" = yes ] && /usr/bin/open "$app"; exit 1; }
tries=0
while kill -0 "$pid" 2>/dev/null; do tries=$((tries + 1)); [ "$tries" -gt 300 ] && exit 1; sleep 0.2; done
rm -rf "$old"
mv "$app" "$old" || { [ -e "$app" ] || mv "$old" "$app"; fail; }
if mv "$new" "$app" && /usr/bin/codesign --verify --deep --strict "$app"; then
  rm -rf "$old"
  [ "$reopen" = yes ] && /usr/bin/open "$app"
  exit 0
fi
rm -rf "$app"; mv "$old" "$app"; fail
`;

/** A new version of the app on a Mac, without Apple's certificate: its own updater accepts only apps that have one. */
export class MacUpdate {
  private ready: { version: string; app: string } | null = null;

  constructor(private folder: string, private own: string | null, private system: string) {}

  /** False: this version has to be put in place by hand, because the app may not be replaced here or that has failed before. */
  can({ version, sha256 }: MacFile): boolean {
    if (!this.own || !sha256) return false;
    try { return readFileSync(path.join(this.folder, 'failed'), 'utf8') !== version; } catch { return true; }
  }

  /** Brings the new app next to the settings, checked and ready to take the place of this one. */
  async prepare(file: MacFile, onPercent: (percent: number) => void) {
    const app = path.join(this.folder, bundle);
    if (existsSync(app)) {
      try { await check(app, file.version, this.system); this.ready = { version: file.version, app }; return; } catch { /* of another version, or only half of it */ }
    }
    rmSync(this.folder, { recursive: true, force: true });
    mkdirSync(this.folder, { recursive: true });
    const image = path.join(this.folder, 'update.dmg');
    const mount = path.join(this.folder, 'image');
    try {
      await download(file, image, onPercent);
    } catch (error) { rmSync(image, { force: true }); throw error; }
    try {
      mkdirSync(mount);
      await run('/usr/bin/hdiutil', 'attach', image, '-nobrowse', '-readonly', '-noautoopen', '-mountpoint', mount);
      try { await run('/usr/bin/ditto', path.join(mount, bundle), app); } finally { await runCommand('/usr/bin/hdiutil', ['detach', mount, '-force']); }
      rmdirSync(mount);
      await check(app, file.version, this.system);
      this.ready = { version: file.version, app };
    } catch (error) {
      // The file is the listed one, so another try would end the same way.
      rmSync(app, { recursive: true, force: true });
      writeFileSync(path.join(this.folder, 'failed'), file.version);
      throw error;
    } finally { rmSync(image, { force: true }); }
  }

  /** The rest happens once this app has ended. */
  replace(reopen: boolean, pid = process.pid) {
    if (!this.ready || !this.own) return;
    const { app, version } = this.ready;
    this.ready = null;
    spawn('/bin/sh', ['-c', replaceScript, 'sh', String(pid), app, this.own, version, reopen ? 'yes' : 'no'], { detached: true, stdio: 'ignore', cwd: '/' }).unref();
  }
}
