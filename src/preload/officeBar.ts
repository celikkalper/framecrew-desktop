import { ipcRenderer } from 'electron';
import type { BarButton, OfficeBar } from '../shared/officeBar';
import type { Lang } from '../shared/strings';

/*
 * Puts the app's buttons into the top row of the office page and hides the office's own switches for language and theme:
 * both are in the app's settings. The app's version is put before the office's, and the office's own notice of a new version is hidden,
 * because the Update button here does both. The page's scripts get no access to this; they only see the elements.
 * If an office has another top row, nothing is placed and the main process shows the menu bar instead.
 */
const order: BarButton[] = ['video', 'chat', 'files', 'settings', 'update', 'offices'];
const menu = () => document.querySelector('header #menu');
const themeButton = () => menu()?.querySelector('svg.lucide-moon, svg.lucide-sun')?.closest('button') ?? null;
const languageSwitch = () => [...(menu()?.querySelectorAll<HTMLElement>('[data-slot="toggle-group"]') ?? [])].find((group) => group.textContent === 'TREN') ?? null;
const versionLink = () => menu()?.querySelector<HTMLElement>('a[href*="/framecrew/releases/tag/"]') ?? null;
const newVersion = () => menu()?.querySelector<HTMLElement>('#new-version') ?? null;

function arrow() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [name, value] of Object.entries({ viewBox: '0 0 24 24', width: '14', height: '14', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'aria-hidden': 'true' })) svg.setAttribute(name, value);
  svg.append(document.createElementNS('http://www.w3.org/2000/svg', 'path'));
  svg.firstElementChild!.setAttribute('d', 'm6 9 6 6 6-6');
  return svg;
}

export function addOfficeBar() {
  let bar: OfficeBar | null = null;
  const group = document.createElement('div');
  group.style.display = 'contents';
  const buttons = new Map(order.map((name) => {
    const button = document.createElement('button');
    button.type = 'button';
    // The office colours the buttons of this row by this name.
    button.dataset.slot = 'button';
    button.append(document.createElement('span'));
    if (name === 'offices' || name === 'files') { button.setAttribute('aria-haspopup', 'menu'); button.append(arrow()); }
    button.addEventListener('click', (event) => {
      // Only a press by the user, not one made by a script of the page.
      if (!event.isTrusted) return;
      const { left, bottom } = button.getBoundingClientRect();
      ipcRenderer.send('office:press', name, { x: left, y: bottom + 4 });
    });
    return [name, button] as const;
  }));
  group.append(...buttons.values());
  const appVersion = document.createElement('span');
  appVersion.style.whiteSpace = 'nowrap';

  function place() {
    const row = menu();
    if (!bar || !row) return;
    if (!row.contains(group)) {
      // The look of the office's own buttons, whatever its version.
      const like = row.querySelector('button');
      if (!like) return;
      for (const button of buttons.values()) button.className = like.className;
      row.prepend(group);
      ipcRenderer.send('office:placed');
    }
    const version = versionLink();
    if (version) {
      if (version.previousElementSibling !== appVersion) {
        // The look of the office's version; its padding would part the two.
        appVersion.className = version.className;
        appVersion.style.paddingRight = version.style.paddingLeft = '0';
        version.before(appVersion);
      }
      appVersion.textContent = `${bar.appVersion} ·${/^v?\d/.test(version.textContent ?? '') ? ` ${bar.office}` : ''}`;
    }
    for (const own of [themeButton(), languageSwitch(), newVersion()]) if (own && own.style.display !== 'none') own.style.display = 'none';
  }
  function show(next: OfficeBar) {
    bar = next;
    for (const [name, button] of buttons) button.firstElementChild!.textContent = next.labels[name];
    const marked = (name: BarButton, on: boolean) => Object.assign(buttons.get(name)!.style, on ? { background: 'var(--foreground)', color: 'var(--background)' } : { background: '', color: '' });
    marked('update', next.updateReady);
    marked('chat', next.chatOpen);
    buttons.get('chat')!.setAttribute('aria-pressed', String(next.chatOpen));
    place();
    setTime();
  }
  /** The office keeps its theme itself, so its own (hidden) button is pressed. The moon stands for "go to night". */
  function setTime() {
    const button = themeButton();
    if (bar && button && (button.querySelector('.lucide-moon') ? 'day' : 'night') !== bar.time) button.click();
  }

  ipcRenderer.on('office:bar', (_event, next: OfficeBar) => show(next));
  ipcRenderer.on('office:lang', (_event, lang: Lang) => {
    [...(languageSwitch()?.querySelectorAll('button') ?? [])].find((button) => button.textContent === lang.toUpperCase())?.click();
  });
  void ipcRenderer.invoke('office:bar').then((first: OfficeBar | null) => {
    if (!first) return;
    show(first);
    // The page draws its top row later, and may draw it anew.
    new MutationObserver(() => {
      if (group.isConnected && appVersion.isConnected && (newVersion()?.style.display ?? 'none') === 'none') return;
      place();
      setTime();
    }).observe(document, { childList: true, subtree: true });
  });
}
