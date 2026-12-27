/** Sending a text from the box under the terminal. Kept apart from the page so it can be tested. */

/** What a running tool offers to the box. */
export interface ToolInput {
  screen(): string;
  /** Puts text in as a paste; `lines` says whether the tool can take several lines that way. */
  paste(text: string): void;
  lines(): boolean;
  write(data: string): void;
}

/** No control characters: a text must not be able to press keys. */
export function clean(text: string, lines: boolean): string {
  const plain = text.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, '').trim();
  return lines ? plain : plain.replace(/\s*\n\s*/g, ' ');
}

/** Lines are wrapped and framed on the screen, so only the letters are compared. */
const letters = (text: string) => text.replace(/[\s│┃|]+/g, '');
const times = (text: string, part: string) => text.split(part).length - 1;
/** Claude Code shows a long paste as "[Pasted text #1 +12 lines]". */
const shown = (screen: string, text: string) => times(letters(screen), letters(text).slice(-24)) + times(letters(screen), '[Pasted');

/** Whether a text can start work of the office: not a command of the tool itself, such as /login, and not a choice in one of its questions. */
export const startsWork = (draft: string) => { const text = draft.trim(); return text.length > 1 && !text.startsWith('/'); };

/** Waits until the office's tools are in the chat. Returns false when they do not come in time. */
export async function officeThere(connected: () => boolean, patience = 20_000, settle = 1500): Promise<boolean> {
  if (connected()) return true;
  for (const end = Date.now() + patience; Date.now() < end;) {
    await wait(100);
    // The tool still reads the list of what the office offers.
    if (connected()) { await wait(settle); return true; }
  }
  return false;
}

const wait = (ms: number) => new Promise((resolve) => { setTimeout(resolve, ms); });

/**
 * Presses Enter only after the text has appeared in the tool. While the tool asks something, for example for a
 * permission, the text does not appear, and an Enter would answer the question. Returns whether the tool took it.
 */
export async function send(tool: ToolInput, draft: string, patience = 2000): Promise<boolean> {
  const text = clean(draft, tool.lines());
  if (!text) return false;
  const before = shown(tool.screen(), text);
  // One letter or digit is a choice in a question of the tool.
  const choice = text.length === 1;
  if (choice) tool.write(text); else tool.paste(text);
  for (const end = Date.now() + (choice ? Math.min(patience, 400) : patience); Date.now() < end;) {
    await wait(50);
    if (shown(tool.screen(), text) > before) {
      await wait(100); // An Enter right behind a paste would count as a part of it.
      if (shown(tool.screen(), text) <= before) continue; // A question has just taken its place.
      tool.write('\r');
      return true;
    }
  }
  return choice;
}
