import '@xterm/xterm/css/xterm.css';
import { FitAddon } from '@xterm/addon-fit';
import { Unicode11Addon } from '@xterm/addon-unicode11';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { Terminal } from '@xterm/xterm';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { terminalOf } from '../../shared/looks';
import { send } from './chatSend';

/** Dark by day too: the tools choose their colours for a dark terminal unless they are told otherwise. */
const coloursFor = (palette: string) => { const { background, foreground, selection } = terminalOf(palette); return { background, foreground, cursor: foreground, cursorAccent: background, selectionBackground: selection }; };
const plainFonts = '"Cascadia Mono", Consolas, Menlo, monospace';
/** A theme's fixed-width font, once its files are there: the terminal measures its letters only when it is set. */
async function setMono(terminal: Terminal, palette: string, wanted: () => boolean, fit: () => void) {
  const { mono } = terminalOf(palette);
  if (mono) await Promise.all([400, 700].map((weight) => document.fonts.load(`${weight} 13px "${mono}"`, 'ağ─│❯'))).catch(() => {});
  if (!wanted()) return;
  terminal.options.fontFamily = mono ? `"${mono}", ${plainFonts}` : plainFonts;
  fit();
}
/** The main process gives only web and mail addresses to the browser. */
const openLink = (_event: MouseEvent, address: string) => { window.open(address); };

/** What the box under the terminal can do with the tool. */
const mac = navigator.platform.startsWith('Mac');

export interface ToolHandle { send(text: string): Promise<boolean>; press(key: 'up' | 'down' | 'enter' | 'escape'): void }

const screenOf = ({ buffer: { active }, rows }: Terminal) => Array.from({ length: rows }, (_, row) => active.getLine(active.baseY + row)?.translateToString(true) ?? '').join('\n');

/** Shows one running tool. */
export function ChatTerminal({ session, label, font, palette, ref }: { session: number; label: string; font: number; palette: string; ref?: Ref<ToolHandle> }) {
  const place = useRef<HTMLDivElement>(null);
  const shown = useRef<{ terminal: Terminal; fit: FitAddon } | null>(null);
  const size = useRef(font);
  const colours = useRef(palette);
  useImperativeHandle(ref, () => ({
    async send(text) {
      const terminal = shown.current?.terminal;
      if (!terminal) return false;
      terminal.scrollToBottom();
      return send({ screen: () => screenOf(terminal), paste: (part) => terminal.paste(part), lines: () => terminal.modes.bracketedPasteMode, write: (data) => window.chat.input(session, data) }, text);
    },
    press(key) {
      const arrow = shown.current?.terminal.modes.applicationCursorKeysMode ? '\u001bO' : '\u001b[';
      window.chat.input(session, { up: `${arrow}A`, down: `${arrow}B`, enter: '\r', escape: '\u001b' }[key]);
    },
  }), [session]);
  useEffect(() => {
    size.current = font;
    if (!shown.current) return;
    shown.current.terminal.options.fontSize = font;
    shown.current.fit.fit();
  }, [font]);
  useEffect(() => {
    colours.current = palette;
    if (!shown.current) return;
    const { terminal, fit } = shown.current;
    terminal.options.theme = coloursFor(palette);
    void setMono(terminal, palette, () => shown.current?.terminal === terminal && colours.current === palette, () => fit.fit());
  }, [palette]);
  useEffect(() => {
    const { chat } = window;
    const terminal = new Terminal({
      theme: coloursFor(colours.current), fontFamily: plainFonts, fontSize: size.current, lineHeight: 1.15, scrollback: 5000, minimumContrastRatio: 4.5,
      allowProposedApi: true, linkHandler: { activate: openLink },
    });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.loadAddon(new Unicode11Addon());
    terminal.unicode.activeVersion = '11';
    terminal.loadAddon(new WebLinksAddon(openLink));
    terminal.open(place.current!);
    shown.current = { terminal, fit };
    terminal.textarea?.setAttribute('aria-label', label);

    terminal.attachCustomKeyEventHandler((event) => {
      const { key, type, ctrlKey, shiftKey, altKey } = event;
      const letter = key.toLowerCase();
      // On a Mac these are Cmd+C and Cmd+V, which the menu does; Ctrl belongs to the tool.
      if (!mac && ctrlKey && !altKey && letter === 'v') return false; // The browser pastes.
      if (!mac && ctrlKey && !altKey && letter === 'c' && terminal.hasSelection()) {
        if (type === 'keydown') { void navigator.clipboard.writeText(terminal.getSelection()); terminal.clearSelection(); event.preventDefault(); }
        return false;
      }
      // A new line instead of sending; a terminal has no key of its own for it.
      if (shiftKey && key === 'Enter') {
        if (type === 'keydown') { chat.input(session, '\u001b\r'); event.preventDefault(); }
        return false;
      }
      return true;
    });

    // While old output is drawn again, the terminal would answer the tool's old questions a second time.
    let silent = false;
    const typed = terminal.onData((data) => { if (!silent) chat.input(session, data); });
    const sized = terminal.onResize(({ cols, rows }) => chat.resize(session, cols, rows));
    const stop = chat.onOutput((output) => {
      if (output.session !== session) return;
      if (!output.whole) { terminal.write(output.data); return; }
      terminal.reset();
      silent = output.seen === true;
      terminal.write(output.data, () => { silent = false; });
    });
    const watch = new ResizeObserver(() => { if (place.current?.clientWidth) fit.fit(); });
    watch.observe(place.current!);
    fit.fit();
    chat.resize(session, terminal.cols, terminal.rows);
    chat.attach(session);
    const first = colours.current;
    if (terminalOf(first).mono) void setMono(terminal, first, () => shown.current?.terminal === terminal && colours.current === first, () => fit.fit());
    return () => { shown.current = null; watch.disconnect(); stop(); typed.dispose(); sized.dispose(); terminal.dispose(); };
  }, [session, label]);
  return <div ref={place} className="h-full overflow-hidden" />;
}
