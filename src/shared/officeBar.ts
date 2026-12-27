/** The app's own buttons in the top row of the office. */
export type BarButton = 'video' | 'chat' | 'files' | 'settings' | 'update' | 'offices';
export interface OfficeBar {
  labels: Record<BarButton, string>;
  /** This app's version, to stand before the office's own, and the word for an office that shows only a number. */
  appVersion: string;
  office: string;
  /** A new version of the office or the app is there. */
  updateReady: boolean;
  chatOpen: boolean;
  time: TimeOfDay;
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
