import { app, dialog, screen, type BaseWindow, type MessageBoxOptions } from 'electron';
import type { Message } from '../shared/message';
import { createWindow, isOwnPage, loadPage, ownPage } from './pages';

const width = 440;
/** Longer than any page needs; then the system's own box asks, so no question gets lost. */
const patience = 8000;
export type MessageOptions = Pick<MessageBoxOptions, 'message' | 'detail' | 'buttons' | 'defaultId' | 'cancelId' | 'title'> & { type: Message['type'] };

/** Like dialog.showMessageBox, in the look of the app. */
export function showMessage(parent: BaseWindow, options: MessageOptions, ok: string): Promise<{ response: number }> {
  const buttons = options.buttons?.length ? options.buttons : [ok];
  const message: Message = { type: options.type, title: options.title ?? app.getName(), message: options.message, detail: options.detail, buttons, defaultId: options.defaultId ?? 0, cancelId: options.cancelId ?? 0 };
  return new Promise((resolve) => {
    // A window that is hidden or minimized would hide its question as well.
    const above = !parent.isDestroyed() && parent.isVisible() && !parent.isMinimized();
    const window = createWindow({
      ...(above ? { parent, modal: true } : {}), width, height: 200, useContentSize: true, title: message.title,
      frame: false, resizable: false, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: above,
    }, isOwnPage);
    let done = false;
    const finish = (response: number) => {
      if (done) return;
      done = true;
      clearTimeout(late);
      resolve({ response });
      if (!window.isDestroyed()) window.destroy();
      if (above && !parent.isDestroyed()) parent.focus();
    };
    const useSystem = () => {
      if (done) return;
      done = true;
      clearTimeout(late);
      window.destroy();
      const box = { ...options, title: message.title, buttons, noLink: true };
      void (parent.isDestroyed() ? dialog.showMessageBox(box) : dialog.showMessageBox(parent, box)).then(({ response }) => resolve({ response }));
    };
    const late = setTimeout(useSystem, patience);
    // Heard from this window's page alone.
    const { ipc } = window.webContents;
    ipc.handle('message:get', () => message);
    ipc.on('message:answer', (_event, button: unknown) => { if (Number.isInteger(button) && buttons[button as number] !== undefined) finish(button as number); });
    ipc.on('message:height', (_event, pixels: unknown) => {
      if (done || typeof pixels !== 'number' || !(pixels > 0)) return;
      clearTimeout(late);
      const around = above ? parent.getBounds() : screen.getPrimaryDisplay().workArea;
      const area = above ? screen.getDisplayMatching(around).workArea : around;
      const height = Math.min(Math.ceil(pixels), area.height - 40);
      const within = (value: number, start: number, room: number) => Math.round(Math.max(start, Math.min(value, start + room)));
      // Once it is on the screen only its height follows: a Mac hangs it from the top of the window itself.
      if (window.isVisible()) { if (window.getSize()[1] !== height) window.setSize(width, height); return; }
      window.setBounds({ x: within(around.x + (around.width - width) / 2, area.x, area.width - width), y: within(around.y + (around.height - height) / 2, area.y, area.height - height), width, height });
      window.show();
      window.focus();
      // A Mac takes its title bar (28 to 32 pixels) off the height while it opens a window above another.
      if (window.getSize()[1] !== height) window.setSize(width, height);
    });
    window.webContents.once('render-process-gone', useSystem);
    window.on('closed', () => finish(message.cancelId));
    void loadPage(window.webContents, `${ownPage}#message`);
  });
}
