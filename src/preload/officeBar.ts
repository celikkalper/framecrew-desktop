import { ipcRenderer } from 'electron';
import type { BarButton, OfficeBar } from '../shared/officeBar';
import type { Lang } from '../shared/strings';

/*
 * Puts the app's buttons into the top row of the office page and hides what the app's settings have instead: the switches for language
 * and theme, the office's version and its notice of a new version. New versions are a number on Settings, and on the button that opens
 * the row in a narrow window. The page's scripts get no access to this; they only see the elements.
 * If an office has another top row, nothing is placed and the main process shows the menu bar instead.
 */
const order: BarButton[] = ['chat', 'files', 'look', 'settings'];
const menu = () => document.querySelector('header #menu');
const themeButton = () => menu()?.querySelector('svg.lucide-moon, svg.lucide-sun')?.closest('button') ?? null;
const languageSwitch = () => [...(menu()?.querySelectorAll<HTMLElement>('[data-slot="toggle-group"]') ?? [])].find((group) => group.textContent === 'TREN') ?? null;
const versionLink = () => menu()?.querySelector<HTMLElement>('a[href*="/framecrew/releases/tag/"]') ?? null;
const menuButton = () => document.querySelector<HTMLElement>('header button[aria-controls="menu"]');
const newVersion = () => menu()?.querySelector<HTMLElement>('#new-version') ?? null;

/** A drawing of Lucide, as the office uses them. */
function icon(size: string, d: string) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [name, value] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(name, value);
  svg.append(document.createElementNS('http://www.w3.org/2000/svg', 'path'));
  svg.firstElementChild!.setAttribute('d', d);
  return svg;
}
const openFolder = () => icon('16', 'm6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2');
const palette = () => icon('16', 'M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8zM13.5 6.5h.01M17.5 10.5h.01M6.5 12.5h.01M8.5 7.5h.01');
const gear = () => icon('16', 'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0');

function badge() {
  const mark = document.createElement('span');
  mark.setAttribute('role', 'img');
  Object.assign(mark.style, {
    position: 'absolute', top: '-8px', right: '-8px', minWidth: '18px', height: '18px', padding: '0 5px', borderRadius: '9px', boxSizing: 'border-box',
    background: '#d92d20', color: '#fff', font: '700 11px/18px system-ui, sans-serif', textAlign: 'center', pointerEvents: 'none',
  });
  return mark;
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
    if (name === 'files' || name === 'look') button.setAttribute('aria-haspopup', name === 'files' ? 'menu' : 'dialog');
    button.addEventListener('click', (event) => {
      // Only a press by the user, not one made by a script of the page.
      if (!event.isTrusted) return;
      const { left, bottom } = button.getBoundingClientRect();
      ipcRenderer.send('office:press', name, { x: left, y: bottom + 4 });
    });
    return [name, button] as const;
  }));
  group.append(...buttons.values());
  const badges = [badge(), badge()] as const;
  // Files, the look and Settings are drawings, as wide as they are high; their names are told by the tooltip and to screen readers.
  const settings = buttons.get('settings')!;
  const files = buttons.get('files')!;
  const look = buttons.get('look')!;
  for (const button of [files, look, settings]) Object.assign(button.style, { position: 'relative', aspectRatio: '1', padding: '0' });
  files.replaceChildren(openFolder());
  look.replaceChildren(palette());
  settings.replaceChildren(gear(), badges[0]);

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
    const opener = menuButton();
    if (opener && !opener.contains(badges[1])) { opener.style.position = 'relative'; opener.append(badges[1]); }
    for (const own of [themeButton(), languageSwitch(), versionLink(), newVersion()]) if (own && own.style.display !== 'none') own.style.display = 'none';
  }
  function show(next: OfficeBar) {
    bar = next;
    buttons.get('chat')!.firstElementChild!.textContent = next.labels.chat;
    for (const [button, label] of [[files, next.labels.files], [look, next.labels.look]] as const) { button.title = label; button.setAttribute('aria-label', label); }
    settings.title = next.labels.settings;
    settings.setAttribute('aria-label', next.updates ? `${next.labels.settings}, ${next.updatesLabel}` : next.labels.settings);
    for (const mark of badges) {
      mark.textContent = String(next.updates);
      mark.setAttribute('aria-label', next.updatesLabel);
      mark.title = next.updatesLabel;
      mark.style.display = next.updates ? '' : 'none';
    }
    const chat = buttons.get('chat')!;
    Object.assign(chat.style, next.chatOpen ? { background: 'var(--foreground)', color: 'var(--background)' } : { background: '', color: '' });
    chat.setAttribute('aria-pressed', String(next.chatOpen));
    place();
    setTime();
    document.documentElement.dataset.look = next.look;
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
  /** The open channel, which the commands of the chat then name, and its open side, which decides what commands there are. */
  let told: string | undefined;
  const tellChannel = () => {
    const { channel = '', places = '' } = document.documentElement?.dataset ?? {};
    const next = `${places}|${channel}`;
    if (next !== told) { told = next; ipcRenderer.send('office:channel', channel, places); }
  };
  window.addEventListener('DOMContentLoaded', () => {
    // From office 1.39 on, each channel's card has a button for a chat, shown only where there is one.
    // With 'commands' an office after 1.57 also shows buttons that put a command into the chat's box.
    document.documentElement.dataset.desktop = 'commands';
    tellChannel();
    new MutationObserver(tellChannel).observe(document.documentElement, { attributes: true, attributeFilter: ['data-channel', 'data-places'] });
  });
  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('button[data-chat]') : null;
    if (button && event.isTrusted) ipcRenderer.send('office:chat', button.dataset.chat, button.dataset.command);
  }, true);
  void ipcRenderer.invoke('office:bar').then((first: OfficeBar | null) => {
    if (!first) return;
    show(first);
    // The page draws its top row later, and may draw it anew.
    new MutationObserver(() => {
      if (group.isConnected && badges[1].isConnected && [versionLink(), newVersion()].every((own) => !own || own.style.display === 'none')) return;
      place();
      setTime();
    }).observe(document, { childList: true, subtree: true });
  });
}
