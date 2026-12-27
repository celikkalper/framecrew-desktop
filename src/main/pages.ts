import { BrowserWindow, shell, type BaseWindow, type BrowserWindowConstructorOptions, type WebContents, type WebPreferences } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { opensInBrowser } from './addresses';
import { resource } from './resources';

export const ownPage = process.env.ELECTRON_RENDERER_URL ?? pathToFileURL(path.join(import.meta.dirname, '../renderer/index.html')).href;

/** The app's own start and settings screens, as opposed to the office page. */
export const isOwnPage = (url: string | undefined) => url !== undefined && url.split(/[?#]/)[0]?.replace(/\/$/, '') === ownPage.replace(/\/$/, '');

export const windowLook = { backgroundColor: '#a9d5d8', icon: resource('icon.png') };
export const pagePreferences: WebPreferences = { preload: path.join(import.meta.dirname, '../preload/index.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false };

/** The page shows only what `belongs` allows; every other link goes to the user's browser. */
export function limitPage(webContents: WebContents, belongs: (url: string) => boolean) {
  const outside = (url: string) => { if (opensInBrowser(url)) void shell.openExternal(url); };
  webContents.on('will-navigate', (event) => { if (!belongs(event.url)) { event.preventDefault(); outside(event.url); } });
  webContents.on('will-redirect', (event) => { if (!belongs(event.url)) event.preventDefault(); });
  webContents.on('will-attach-webview', (event) => event.preventDefault());
  webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
}

/** Pages may copy text, and the office may show a video on the whole screen. No camera, location or the like. */
export function limitPermissions(office: WebContents) {
  office.session.setPermissionRequestHandler((page, permission, answer) => answer(permission === 'clipboard-sanitized-write' || (permission === 'fullscreen' && page === office)));
}

export function createWindow(options: BrowserWindowConstructorOptions, belongs: (url: string) => boolean): BrowserWindow {
  const window = new BrowserWindow({ show: false, ...windowLook, ...options, webPreferences: pagePreferences });
  limitPage(window.webContents, belongs);
  return window;
}

/** A load that a newer one replaced is not an error. */
export async function loadPage(page: WebContents, url: string) {
  try { await page.loadURL(url); } catch (error) { if ((error as { code?: string }).code !== 'ERR_ABORTED') console.error(error); }
}

export function bringForward(window: BaseWindow) {
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}
