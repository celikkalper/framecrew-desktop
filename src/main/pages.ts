import { BrowserWindow, shell, type BrowserWindowConstructorOptions } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { opensInBrowser } from './addresses';
import { resource } from './resources';

export const ownPage = process.env.ELECTRON_RENDERER_URL ?? pathToFileURL(path.join(import.meta.dirname, '../renderer/index.html')).href;

/** The app's own start and settings screens, as opposed to the office page. */
export const isOwnPage = (url: string | undefined) => url !== undefined && url.split(/[?#]/)[0]?.replace(/\/$/, '') === ownPage.replace(/\/$/, '');

/** A window that shows only what `belongs` allows; every other link goes to the user's browser. */
export function createWindow(options: BrowserWindowConstructorOptions, belongs: (url: string) => boolean): BrowserWindow {
  const window = new BrowserWindow({
    show: false, backgroundColor: '#a9d5d8', icon: resource('icon.png'), autoHideMenuBar: true, ...options,
    webPreferences: { preload: path.join(import.meta.dirname, '../preload/index.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  const outside = (url: string) => { if (opensInBrowser(url)) void shell.openExternal(url); };
  const { webContents } = window;
  webContents.on('will-navigate', (event) => { if (!belongs(event.url)) { event.preventDefault(); outside(event.url); } });
  webContents.on('will-redirect', (event) => { if (!belongs(event.url)) event.preventDefault(); });
  webContents.on('will-attach-webview', (event) => event.preventDefault());
  webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  return window;
}

/** A load that a newer one replaced is not an error. */
export async function loadPage(window: BrowserWindow, url: string) {
  try { await window.loadURL(url); } catch (error) { if ((error as { code?: string }).code !== 'ERR_ABORTED') console.error(error); }
}

export function bringForward(window: BrowserWindow) {
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}
