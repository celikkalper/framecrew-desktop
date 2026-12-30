import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { strings } from '../../shared/strings';
import { LookSection } from './LookSection';
import { useAppState } from './useAppState';
import { Button } from '@/components/ui/button';

/** Light or dark, palettes, themes and fonts, over the office, so that each choice is seen at once. The room around it holds its shadow. */
export function LookScreen() {
  const state = useAppState();
  /** Counts the openings. */
  const [opened, setOpened] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => window.menu.onOpen(() => setOpened((count) => count + 1)), []);
  const ready = state !== null && opened > 0;
  useLayoutEffect(() => {
    if (!ready) return;
    const panel = box.current!;
    panel.scrollTop = 0;
    panel.focus();
    const tell = () => window.menu.size(panel.offsetWidth + 24, panel.firstElementChild!.clientHeight + 26);
    // The first time by itself: nothing is watched while the page is hidden. Then another font may make it higher or lower.
    void document.fonts.ready.then(tell);
    const watch = new ResizeObserver(tell);
    watch.observe(panel.firstElementChild!);
    return () => watch.disconnect();
  }, [ready, opened]);
  if (!ready) return null;
  const { lang, theme, look, time } = state;
  const s = strings[lang];
  return (
    <main className="h-screen overflow-hidden p-3" onMouseDown={(event) => { if (event.target === event.currentTarget) window.menu.pick(null); }}>
      <div ref={box} role="dialog" aria-label={s.appearance} tabIndex={-1} onKeyDown={(event) => { if (event.key === 'Escape') window.menu.pick(null); }} className="max-h-full w-md overflow-y-auto rounded-lg border border-strong bg-card shadow-lg outline-none [scrollbar-color:var(--strong)_transparent] [scrollbar-width:thin]">
        <div className="grid gap-3 p-4">
          <h1 className="text-sm font-semibold">{s.appearance}</h1>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-medium">{s.theme}</p>
            <div className="flex gap-2">{([['auto', s.themeAuto], ['day', s.themeDay], ['night', s.themeNight]] as const).map(([id, name]) => <Button key={id} aria-pressed={theme === id} onClick={() => void window.desktop.act('setTheme', id)}>{name}</Button>)}</div>
          </div>
          <LookSection lang={lang} look={look} time={time} />
        </div>
      </div>
    </main>
  );
}
