// Opens real message windows above a window and measures them: nothing may be cut off or scroll. Started by messageSize.mjs.
import { app, BrowserWindow, ipcMain, type WebContents } from 'electron';
import { mkdirSync, writeFileSync } from 'node:fs';
import { showMessage } from '../src/main/messageWindow';
import { strings } from '../src/shared/strings';

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
const measure = (page: WebContents) => page.executeJavaScript(`(() => {
  const root = document.scrollingElement, main = document.querySelector('main'), area = main.children[1], last = [...document.querySelectorAll('footer button')].at(-1).getBoundingClientRect();
  return { view: innerHeight, page: root.scrollHeight, card: main.offsetHeight, hidden: area.scrollHeight - area.clientHeight, buttonEnd: Math.round(last.bottom) };
})()`) as Promise<{ view: number; page: number; card: number; hidden: number; buttonEnd: number }>;

void app.whenReady().then(async () => {
  const look = { palette: 'office', font: 'onest' };
  ipcMain.handle('app:get', () => ({ lang: 'tr', time: 'day', look }));
  mkdirSync('dist', { recursive: true });
  const parent = new BrowserWindow({ width: 1100, height: 750 });
  await parent.loadURL('data:text/html,<body style="background:teal">');
  const t = strings.tr;
  let failed = false;
  for (const font of ['onest', 'montserrat']) for (const [name, options] of Object.entries({
    chat: { type: 'question' as const, message: t.replaceChat, detail: `Antigravity · Hatch and Keep\n\n${t.replaceChatText}`, buttons: [t.endChat, t.cancel], defaultId: 1, cancelId: 1 },
    short: { type: 'info' as const, message: t.updateDone },
    long: { type: 'warning' as const, message: t.updateStopped, detail: 'Satır\n'.repeat(60) },
  })) {
    look.font = font;
    const answer = showMessage(parent, options, 'Tamam');
    await wait(2500);
    const window = BrowserWindow.getAllWindows().find((one) => one !== parent);
    if (!window) { console.log(`${font} ${name}: NO WINDOW`); failed = true; continue; }
    const size = await measure(window.webContents);
    const good = window.isVisible() && size.page <= size.view && size.buttonEnd <= size.view && size.hidden === 0 && size.card >= size.view - 1;
    if (!good) failed = true;
    console.log(`${font} ${name}: ${good ? 'OK' : 'CUT OFF'} bounds ${JSON.stringify(window.getBounds())} ${JSON.stringify(size)}`);
    writeFileSync(`dist/message-${font}-${name}.png`, (await window.webContents.capturePage()).toPNG());
    // A system that gives the window another height: it grows back.
    window.setSize(440, 120);
    await wait(700);
    const again = await measure(window.webContents);
    if (again.view !== size.view) { failed = true; console.log(`${font} ${name}: STAYS SMALL ${JSON.stringify(again)}`); }
    window.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
    await Promise.race([answer, wait(1500)]);
    if (!window.isDestroyed()) window.destroy();
    await wait(300);
  }
  app.exit(failed ? 1 : 0);
});
