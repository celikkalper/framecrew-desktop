import { Menu, WebContentsView, type BaseWindow, type WebContents } from 'electron';
import type { MenuLine } from '../shared/menu';
import type { Point } from '../shared/officeBar';
import { isOwnPage, limitPage, loadPage, ownPage, pagePreferences } from './pages';

export type MenuEntry = MenuLine & { click?: () => void };

/** Room around the menu for its shadow. */
const edge = 12;
/** Then the system's own menu opens, so that no button does nothing. */
const patience = 3000;

/** Where the menu goes: at the point, but as a whole inside the window. */
export function placeMenu({ x, y }: Point, size: { width: number; height: number }, room: { width: number; height: number }) {
  const width = Math.min(Math.ceil(size.width), room.width);
  const height = Math.min(Math.ceil(size.height), room.height);
  const within = (value: number, most: number) => Math.round(Math.max(0, Math.min(value, most)));
  return { x: within(x - edge, room.width - width), y: within(y - edge, room.height - height), width, height };
}

/** What lies over the pages of the main window: its menus, or the look (LookScreen). One page is kept for each, so that only the first opening takes a moment. */
export class MenuLayer {
  private view: WebContentsView | null = null;
  private open: { entries: MenuEntry[]; at: Point; from: WebContents; late: NodeJS.Timeout } | null = null;
  private left = { at: '', time: 0 };

  /** `otherwise` stands in for a page that draws no menu and did not come. */
  constructor(private readonly window: BaseWindow, private readonly name: 'menu' | 'look' = 'menu', private readonly otherwise?: () => void) {
    for (const change of ['blur', 'resize', 'hide'] as const) window.on(change as 'blur', () => this.close());
  }

  /** The page that draws the menus, for the state it shows. */
  get page() { return this.view?.webContents ?? null; }

  /** `at` counts from the corner of the window's content; `from` gets the keyboard back. */
  show(entries: MenuEntry[], at: Point, from: WebContents) {
    const place = `${at.x},${at.y}`;
    // The press on its button that closed the menu does not open it again.
    if (this.left.at === place && Date.now() - this.left.time < 300) return;
    this.close();
    const late = setTimeout(() => {
      this.close();
      if (this.otherwise) return this.otherwise();
      Menu.buildFromTemplate(entries.map((entry) => (entry.kind === 'line' ? { type: 'separator' } : { label: entry.label.replaceAll('&', '&&'), enabled: entry.kind === 'item' && !entry.disabled, click: entry.click }))).popup({ window: this.window, x: Math.round(at.x), y: Math.round(at.y) });
    }, patience);
    this.open = { entries, at, from, late };
    if (!this.view) this.view = this.make();
    else this.tell();
  }

  private make() {
    const view = new WebContentsView({ webPreferences: pagePreferences });
    view.setBackgroundColor('#00000000');
    view.setVisible(false);
    view.setBounds({ x: 0, y: 0, width: 400, height: 400 });
    this.window.contentView.addChildView(view);
    const page = view.webContents;
    limitPage(page, isOwnPage);
    // Heard from this page alone.
    page.ipc.on('menu:ready', () => this.tell());
    page.ipc.on('menu:size', (_event, width: unknown, height: unknown) => { if (typeof width === 'number' && typeof height === 'number' && width > 0 && height > 0) this.fit(width, height); });
    page.ipc.on('menu:pick', (_event, index: unknown) => {
      const entry = typeof index === 'number' ? this.open?.entries[index] : undefined;
      const from = this.open?.from;
      this.close();
      if (from && !from.isDestroyed()) from.focus();
      if (entry?.kind === 'item' && !entry.disabled) entry.click?.();
    });
    // A press anywhere else, also in the chat beside it.
    page.on('blur', () => this.close());
    page.once('render-process-gone', () => { this.close(); this.window.contentView.removeChildView(view); this.view = null; });
    void loadPage(page, `${ownPage}#${this.name}`);
    return view;
  }

  private tell() {
    if (this.open) this.page?.send('menu:open', this.open.entries.map(({ click: _click, ...line }) => line));
  }

  private fit(width: number, height: number) {
    if (!this.open || !this.view) return;
    clearTimeout(this.open.late);
    const room = this.window.getContentBounds();
    this.view.setBounds(placeMenu(this.open.at, { width, height }, room));
    this.view.setVisible(true);
    this.view.webContents.focus();
  }

  close() {
    if (!this.open) return;
    clearTimeout(this.open.late);
    this.left = { at: `${this.open.at.x},${this.open.at.y}`, time: Date.now() };
    this.open = null;
    this.view?.setVisible(false);
  }
}
