import updater from 'electron-updater';
import type { AppUpdate } from '../shared/appState';

const every = 6 * 60 * 60_000;

/** New versions of this app, from the releases of its repository. Nothing is downloaded or installed before the user asks. */
export class AppUpdater {
  state: AppUpdate;
  private timer: NodeJS.Timeout | undefined;

  constructor(installed: boolean, private onChange: () => void) {
    this.state = { status: installed ? 'idle' : 'unavailable' };
    if (!installed) return;
    const { autoUpdater } = updater;
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = false;
    autoUpdater.logger = null;
    autoUpdater.on('update-available', ({ version }) => this.set({ status: 'available', version }));
    autoUpdater.on('update-not-available', () => this.set({ status: 'current' }));
    autoUpdater.on('download-progress', ({ percent }) => this.set({ ...this.state, status: 'downloading', percent: Math.round(percent) }));
    autoUpdater.on('error', (error) => { console.error(error); this.set({ status: 'failed' }); });
  }

  start() {
    if (this.state.status === 'unavailable') return;
    void this.check();
    this.timer = setInterval(() => void this.check(), every);
  }
  stop() { clearInterval(this.timer); }

  async check() {
    if (['unavailable', 'checking', 'downloading'].includes(this.state.status)) return;
    this.set({ status: 'checking' });
    try { await updater.autoUpdater.checkForUpdates(); } catch { this.set({ status: 'failed' }); }
  }

  /** True when the new version is ready to be installed. */
  async download(): Promise<boolean> {
    if (this.state.status !== 'available') return false;
    this.set({ ...this.state, status: 'downloading', percent: 0 });
    try { await updater.autoUpdater.downloadUpdate(); return true; } catch { this.set({ status: 'failed' }); return false; }
  }
  waitAgain(version?: string) { this.set({ status: 'available', version }); }

  /** Closes the app, installs and opens it again. */
  install() { updater.autoUpdater.quitAndInstall(true, true); }

  private set(state: AppUpdate) { this.state = state; this.onChange(); }
}
