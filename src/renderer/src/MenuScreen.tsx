import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { MenuLine } from '../../shared/menu';
import { useAppState } from './useAppState';

/** A menu of the main window, in the colours of the theme. The room around it holds its shadow. */
export function MenuScreen() {
  const state = useAppState();
  /** A new object with each opening, also for the same lines. */
  const [menu, setMenu] = useState<{ lines: MenuLine[] } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const items = () => [...(box.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
  useEffect(() => window.menu.onOpen((lines) => setMenu({ lines })), []);
  const ready = state !== null && menu !== null;
  useLayoutEffect(() => {
    if (!ready) return;
    void document.fonts.ready.then(() => {
      const menuBox = box.current!;
      // Its full size, not the one the last menu left room for.
      menuBox.style.maxHeight = 'none';
      window.menu.size(menuBox.offsetWidth + 24, menuBox.offsetHeight + 24);
      menuBox.style.maxHeight = '';
      menuBox.scrollTop = 0;
      menuBox.focus();
    });
  }, [ready, menu]);
  if (!ready) return null;

  const key = (event: KeyboardEvent) => {
    if (event.key === 'Escape' || event.key === 'Tab') { event.preventDefault(); return window.menu.pick(null); }
    const all = items();
    const now = all.indexOf(document.activeElement as HTMLButtonElement);
    const next = { ArrowDown: now + 1, ArrowUp: now < 0 ? all.length - 1 : now - 1 + all.length, Home: 0, End: all.length - 1 }[event.key];
    if (next === undefined || !all.length) return;
    event.preventDefault();
    all[next % all.length]!.focus();
  };
  return (
    <main className="h-screen overflow-hidden p-3" onMouseDown={(event) => { if (event.target === event.currentTarget) window.menu.pick(null); }} onContextMenu={(event) => event.preventDefault()}>
      <div ref={box} role="menu" tabIndex={-1} onKeyDown={key} className="max-h-full w-max max-w-80 min-w-44 overflow-y-auto rounded-lg border border-strong bg-card p-1 shadow-lg outline-none [scrollbar-color:var(--strong)_transparent] [scrollbar-width:thin]">
        {menu.lines.map((line, index) => (line.kind === 'line' ? <div key={index} role="separator" className="mx-1 my-1 h-px bg-border" />
          : line.kind === 'title' ? <p key={index} className="px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground">{line.label}</p>
            : <button key={index} type="button" role="menuitem" disabled={line.disabled} title={line.label.length > 38 ? line.label : undefined} onClick={() => window.menu.pick(index)} onMouseEnter={({ currentTarget }) => currentTarget.focus()} className="block min-h-8 w-full truncate rounded-md px-2 py-1 text-left text-[13px] font-semibold outline-none focus:bg-accent disabled:opacity-60">{line.label}</button>))}
      </div>
    </main>
  );
}
