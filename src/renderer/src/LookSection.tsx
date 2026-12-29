import type { CSSProperties } from 'react';
import type { AppState } from '../../shared/appState';
import { coloursOf, fontOf, fonts, seeds } from '../../shared/looks';
import { strings } from '../../shared/strings';
import { themes } from '../../shared/themes';

/** The palettes and fonts to choose from, for this app and the office alike; a click shows the choice at once. */
export function LookSection({ lang, look, time }: Pick<AppState, 'lang' | 'look' | 'time'>) {
  const s = strings[lang];
  const { act } = window.desktop;
  return (
    <div className="grid gap-2">
      <label className="flex items-center justify-between gap-2 text-[13px] font-medium">{s.font}
        <select value={look.font} onChange={(event) => void act('setFont', event.target.value)} className="h-8 rounded-md border bg-accent px-2 text-[13px] font-semibold">
          {fonts.map(({ id, name, family }) => <option key={id} value={id} className="bg-[Canvas] text-[CanvasText]" style={{ fontFamily: family }}>{name}</option>)}
        </select>
      </label>
      {([[s.palette, seeds], [s.themes, themes]] as const).map(([title, group]) => (
        <div key={title} role="group" aria-label={title} className="grid gap-1.5">
          <h3 className="text-[13px] font-medium">{title}</h3>
          <div className="flex flex-wrap gap-1.5">
            {group.map((palette) => {
              const c = coloursOf(palette, time);
              return (
                <button key={palette.id} type="button" aria-pressed={look.palette === palette.id} onClick={() => void act('setPalette', palette.id)} style={{ fontFamily: fontOf(palette) }} className="flex h-7 items-center gap-1.5 rounded-md border bg-cell px-2 text-xs font-medium hover:bg-accent aria-pressed:border-foreground aria-pressed:bg-selected">
                  <span className="flex -space-x-1" aria-hidden="true">{[c.background, c.selected, c.main ?? c.strong].map((colour, n) => <span key={n} className="size-3 rounded-full border border-foreground/25 bg-(--shade)" style={{ '--shade': colour } as CSSProperties} />)}</span>
                  {palette.name[lang === 'tr' ? 0 : 1]}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
