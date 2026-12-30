/** A line of a menu the app draws itself, so that it has the colours of the theme. */
export type MenuLine = { kind: 'title' | 'item'; label: string; disabled?: boolean } | { kind: 'line' };
/** The bridge of the menu's page alone. */
export interface MenuBridge {
  /** Comes with each opening; the page answers with its size. */
  onOpen(listener: (lines: MenuLine[]) => void): () => void;
  size(width: number, height: number): void;
  /** The place of the chosen line; null closes the menu. */
  pick(index: number | null): void;
}
