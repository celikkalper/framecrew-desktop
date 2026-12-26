import updater from 'electron-updater';
import type { AppUpdate } from '../shared/appState';

const every = 3 * 60 * 60_000;

/**
 * New versions of this app, from the releases of its repository. They are looked for and downloaded in the background;
 * the user installs one with a click, or it is installed when the app is quit.
 */
export class AppUpdater {
  state: AppUpdate;
  private timer: NodeJS.Timeout | undefined;
  private asking: Promise<void> | undefined;

  constructor(installed: boolean, private onChange: () => void, private onReady: (version: string) => void) {
    this.state = { status: installed ? 'idle' : 'unavailable' };
    if (!installed) return;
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
    this.set({ status: 'checking' });
    try {
      const result = await updater.autoUpdater.checkForUpdates();
      // A failed download is reported by the 'error' event.
      result?.downloadPromise?.catch(() => {});
    } catch { this.set({ status: 'failed' }); }
  }

  /** Closes the app, installs and opens it again. */
  install() { updater.autoUpdater.quitAndInstall(true, true); }
  /** Whether quitting may install the downloaded version. */
  installOnQuit(allowed: boolean) { updater.autoUpdater.autoInstallOnAppQuit = allowed; }

  private set(state: AppUpdate) { this.state = state; this.onChange(); }
}
