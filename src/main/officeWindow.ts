import type { BrowserWindow } from 'electron';
import { isAddressOf } from './addresses';
import { bringForward, createWindow, isOwnPage, loadPage, ownPage } from './pages';

/** The main window: it shows either the app's own start screen or the office of the chosen folder. */
export class OfficeWindow {
  readonly window: BrowserWindow;
  /** The office on the window; null while the start screen is shown. */
  private shown: { folder: string; origin: string } | null = null;

  constructor({ hidden }: { hidden: boolean }) {
    this.window = createWindow({ width: 1440, height: 900, minWidth: 420, minHeight: 480 }, (url) => isOwnPage(url) || isAddressOf(url, this.shown?.origin ?? null));
    if (!hidden) this.window.once('ready-to-show', () => this.window.show());
  }

  async showStart() {
    this.shown = null;
    if (!isOwnPage(this.window.webContents.getURL())) await loadPage(this.window, ownPage);
  }

  /** `address` is the part after #: the channel and job to show. Without one, an office that is already shown stays as it is. */
  async showOffice(folder: string, webPort: number, address = '') {
    const origin = `http://127.0.0.1:${webPort}`;
    const other = this.shown?.folder !== folder || this.shown.origin !== origin;
    this.shown = { folder, origin };
    if (other || address) await loadPage(this.window, `${origin}/${address ? `#${address}` : ''}`);
  }

  /** What the user looks at in this folder's office now, to come back to it later. */
  addressIn(folder: string): string | null {
    const url = this.window.webContents.getURL();
    return this.shown?.folder === folder && isAddressOf(url, this.shown.origin) ? new URL(url).hash.slice(1) : null;
  }

  bringForward() { bringForward(this.window); }
}
