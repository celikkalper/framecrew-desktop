/** The app's own buttons in the top row of the office. */
export type BarButton = 'chat' | 'files' | 'settings' | 'offices';
export interface OfficeBar {
  labels: Record<BarButton, string>;
  /** How many new versions wait: of the office, of the app. A number on Settings, with these words for it. */
  updates: number;
  updatesLabel: string;
  chatOpen: boolean;
  time: TimeOfDay;
  /** Palette and font, as the office has them on <html data-look> (from office 1.41 on). */
  look: string;
}

export type TimeOfDay = 'day' | 'night';
export type Theme = 'auto' | TimeOfDay;
export const isTheme = (value: unknown): value is Theme => value === 'auto' || value === 'day' || value === 'night';
/** 'auto' follows the clock, with the hours of the office. */
export const timeFor = (theme: Theme, hour: number): TimeOfDay => (theme !== 'auto' ? theme : hour >= 7 && hour < 19 ? 'day' : 'night');

/** Where a menu opens, in the page's own pixels. */
export interface Point { x: number; y: number }
export const isPoint = (value: unknown): value is Point => {
  const { x, y } = (value ?? {}) as Partial<Point>;
  return Number.isFinite(x) && Number.isFinite(y);
};
