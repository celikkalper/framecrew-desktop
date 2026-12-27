import updater from 'electron-updater';
import type { AppUpdate } from '../shared/appState';
import { isOlder, latestForMac } from './officeUpdater';
import { mac } from './platform';

/** The page to download a version from: the newest page may have no files for a Mac. */
export const appPage = (version: string) => `https://github.com/celikkalper/framecrew-desktop/releases/tag/v${version}`;
const every = 3 * 60 * 60_000;

/**
 * New versions of this app, from the releases of its repository. They are looked for and downloaded in the background;
 * the user installs one with a click, or it is installed when the app is quit. On a Mac an app without Apple's certificate cannot
 * replace itself: there a new version is only announced ('available'), and the user downloads it.
 */
export class AppUpdater {
  state: AppUpdate;
  private timer: NodeJS.Timeout | undefined;
  private asking: Promise<void> | undefined;

  constructor(installed: boolean, private current: string, private onChange: () => void, private onReady: (version: string) => void) {
    this.state = { status: installed ? 'idle' : 'unavailable' };
    if (!installed || mac) return;
    const { autoUpdater } = updater;
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.logger = null;
    autoUpdater.on('update-available', ({ version }) => this.set({ status: 'downloading', version, percent: 0 }));
    autoUpdater.on('update-not-available', () => this.set({ status: 'current' }));
    autoUpdater.on('download-progress', ({ percent }) => this.set({ ...this.state, status: 'downloading', percent: Math.round(percent) }));
    autoUpdater.on('update-downloaded', ({ version }) => { this.set({ status: 'ready', version }); this.onReady(version); });
    autoUpdater.on('error', (error) => { console.error(error); this.set({ status: 'failed' }); });
  }

  start() {
    if (this.state.status === 'unavailable') return;
    void this.check();
    this.timer = setInterval(() => void this.check(), every);
  }
  stop() { clearInterval(this.timer); }

  /** Ends when it is known whether there is a new version; the download then goes on by itself. */
  check(): Promise<void> {
    this.asking ??= this.ask().finally(() => { this.asking = undefined; });
    return this.asking;
  }
  private async ask() {
    if (['unavailable', 'downloading', 'ready'].includes(this.state.status)) return;
    if (mac) return this.look();
    this.set({ status: 'checking' });
    try {
      const result = await updater.autoUpdater.checkForUpdates();
      // A failed download is reported by the 'error' event.
      result?.downloadPromise?.catch(() => {});
    } catch { this.set({ status: 'failed' }); }
  }

  private async look() {
    const known = this.state.version;
    if (!known) this.set({ status: 'checking' });
    const version = await latestForMac();
    if (!version) { if (!known) this.set({ status: 'failed' }); return; }
    if (!isOlder(this.current, version)) return this.set({ status: 'current' });
    this.set({ status: 'available', version });
    if (version !== known) this.onReady(version);
  }

  /** Closes the app, installs and opens it again. */
  install() { updater.autoUpdater.quitAndInstall(true, true); }
  /** Whether quitting may install the downloaded version. */
  installOnQuit(allowed: boolean) { if (!mac) updater.autoUpdater.autoInstallOnAppQuit = allowed; }

  private set(state: AppUpdate) { this.state = state; this.onChange(); }
}
