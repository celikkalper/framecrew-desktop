/** A question or a notice of the app, shown in a window of its own look instead of the system's. */
export interface Message { type: 'info' | 'question' | 'warning'; title: string; message: string; detail?: string; buttons: string[]; /** Has the keyboard first. */ defaultId: number; /** What Esc and closing the window mean. */ cancelId: number }
/** The bridge of that window alone. */
export interface MessageBridge {
  get(): Promise<Message>;
  /** The window becomes as tall as its text needs. */
  height(pixels: number): void;
  answer(button: number): void;
}
