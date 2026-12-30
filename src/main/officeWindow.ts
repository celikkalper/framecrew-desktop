import { BaseWindow, WebContentsView } from 'electron';
import { isAddressOf } from './addresses';
import { MenuLayer } from './menuLayer';
import { mac } from './platform';
import { bringForward, isOwnPage, limitPage, loadPage, ownPage, pagePreferences, windowLook } from './pages';

/** Time for the office page to draw its top row. */
const barTime = 5000;
/** Below this the office is not usable next to the chat; then the chat gets the whole window. */
const narrowestOffice = 380;
const narrowestChat = 340;

/** How wide the chat is in a window of this width. */
export function chatWidth(wanted: number, window: number): number {
  const most = window - narrowestOffice;
  return most < narrowestChat ? window : Math.round(Math.min(most, Math.max(narrowestChat, wanted)));
}

/** The main window: the office of the chosen folder, or the app's own start screen, and the chat to the right of it. */
export class OfficeWindow {
  private unplaced: NodeJS.Timeout | undefined;
  readonly window: BaseWindow;
  private readonly office = new WebContentsView({ webPreferences: pagePreferences });
  private readonly side = new WebContentsView({ webPreferences: pagePreferences });
  /** Menus over both parts. */
  readonly menu: MenuLayer;
  /** Colours, themes and fonts, over both parts as well. */
  readonly look: MenuLayer;
  /** The part the user worked in last; it gets the keyboard back with the window. */
  private active = this.office;
  /** The office on the window; null while the start screen is shown. */
  private shown: { folder: string; origin: string } | null = null;
  private chat = { open: false, width: 0 };
  /** The office shows a video on the whole screen; the chat and the menu bar wait until it is over. */
  private filled = false;
  private menuBar = false;

  constructor({ hidden, openSettings }: { hidden: boolean; openSettings: () => void }) {
    this.window = new BaseWindow({ ...windowLook, width: 1440, height: 900, minWidth: 640, minHeight: 600, show: false });
    this.menu = new MenuLayer(this.window);
    this.look = new MenuLayer(this.window, 'look', openSettings);
    this.side.setVisible(false);
    for (const view of [this.office, this.side]) {
      view.setBackgroundColor(windowLook.backgroundColor);
      this.window.contentView.addChildView(view);
      view.webContents.on('focus', () => { this.active = view; });
    }
    limitPage(this.page, (url) => isOwnPage(url) || isAddressOf(url, this.shown?.origin ?? null));
    limitPage(this.chatPage, isOwnPage);
    this.window.on('resize', () => this.arrange());
    // A page that changed while the window was minimized stays unpainted until it is shown anew.
    for (const back of ['show', 'restore'] as const) this.window.on(back as 'show', () => this.paint());
    this.window.on('focus', () => this.active.webContents.focus());
    this.arrange();
    this.showMenuBar(false);
    this.page.on('page-title-updated', (_event, title) => this.window.setTitle(title));
    // Before the page runs, so that its answer (barPlaced) always comes later.
    this.page.on('did-navigate', () => {
      clearTimeout(this.unplaced);
      if (!this.showsOffice(this.page.getURL())) this.showMenuBar(false);
      // An office with another top row, or without one: the menu bar has the same buttons.
      else this.unplaced = setTimeout(() => this.showMenuBar(true), barTime);
    });
    this.page.on('enter-html-full-screen', () => this.fill(true));
    this.page.on('leave-html-full-screen', () => this.fill(false));
    if (!hidden) this.page.once('dom-ready', () => this.window.show());
    void loadPage(this.chatPage, `${ownPage}#chat`);
  }

  get page() { return this.office.webContents; }
  get chatPage() { return this.side.webContents; }
  /** Where the chat begins in the window. */
  get chatLeft() { return this.side.getBounds().x; }

  private showMenuBar(visible: boolean) {
    this.menuBar = visible;
    if (!mac) this.window.setMenuBarVisibility(visible && !this.filled);
    this.arrange();
  }

  private fill(filled: boolean) {
    this.filled = filled;
    this.showMenuBar(this.menuBar);
  }

  private arrange() {
    const { width, height } = this.window.getContentBounds();
    const chat = this.chat.open && !this.filled ? chatWidth(this.chat.width, width) : 0;
    this.side.setVisible(chat > 0);
    this.office.setVisible(chat < width);
    if (chat < width) this.office.setBounds({ x: 0, y: 0, width: width - chat, height });
    if (chat) this.side.setBounds({ x: width - chat, y: 0, width: chat, height });
  }

  private paint() {
    this.office.setVisible(false);
    this.side.setVisible(false);
    this.arrange();
    if (this.window.isFocused()) this.active.webContents.focus();
  }

  setChat(open: boolean, width: number) {
    const changed = this.chat.open !== open;
    if (!changed && this.chat.width === width) return;
    this.chat = { open, width };
    this.arrange();
    if (!changed) return;
    this.active = open ? this.side : this.office;
    if (this.window.isFocused()) this.active.webContents.focus();
  }

  async showStart() {
    this.shown = null;
    if (!isOwnPage(this.page.getURL())) await loadPage(this.page, ownPage);
  }

  /** `address` is the part after #: the channel and job to show. Without one, an office that is already shown stays as it is. */
  async showOffice(folder: string, webPort: number, address = '') {
    const origin = `http://127.0.0.1:${webPort}`;
    const other = this.shown?.folder !== folder || this.shown.origin !== origin;
    this.shown = { folder, origin };
    if (other || address) await loadPage(this.page, `${origin}/${address ? `#${address}` : ''}`);
  }

  /** What the user looks at in this folder's office now, to come back to it later. */
  addressIn(folder: string): string | null {
    const url = this.page.getURL();
    return this.shown?.folder === folder && isAddressOf(url, this.shown.origin) ? new URL(url).hash.slice(1) : null;
  }

  showsOffice(url: string | undefined) { return url !== undefined && isAddressOf(url, this.shown?.origin ?? null); }

  /** The app's buttons are in the top row of the office. */
  barPlaced() {
    clearTimeout(this.unplaced);
    this.showMenuBar(false);
  }

  hide() {
    if (!mac || !this.window.isFullScreen()) return this.window.hide();
    // A hidden full-screen window leaves a black screen on a Mac.
    this.window.once('leave-full-screen', () => this.window.hide());
    this.window.setFullScreen(false);
  }

  bringForward() { bringForward(this.window); }
}
