/** The AI tools that can run in the chat panel. Their own programs do the work and the sign-in; the app only shows them. */
export const chatTools = ['claude', 'antigravity'] as const;
export type ChatTool = (typeof chatTools)[number];
export const chatToolNames: Record<ChatTool, string> = { claude: 'Claude Code', antigravity: 'Antigravity' };
export const isChatTool = (value: unknown): value is ChatTool => chatTools.includes(value as ChatTool);

export interface ChatToolState {
  id: ChatTool;
  installed: boolean;
  /** 'command': the office has a command that prepares the folder for this tool. 'chat': the user asks for it in the chat. */
  setup: 'done' | 'command' | 'chat';
  /** The chat of the shown folder; it stays readable after its end. */
  session: number | null;
  running: boolean;
  /** The office's own tools have arrived in this chat. A first message before that starts work the office knows nothing about. */
  connected: boolean;
}
export interface ChatState { /** The channel that is open on the office screen. */ channel: string | null; open: boolean; tool: ChatTool; font: number; tools: ChatToolState[] }
/** Size of the letters in the chat, in pixels. */
export const chatFont = { min: 10, normal: 13, max: 22 };
export const isChatFont = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= chatFont.min && Number(value) <= chatFont.max;

export interface ChatOutput {
  session: number;
  data: string;
  /** Everything so far, for a page that shows this chat anew. */
  whole?: boolean;
  /** The page had it before: questions of the tool in it were answered then. */
  seen?: boolean;
}

/** What the chat page gets besides the bridge of the app's own pages. */
export interface ChatBridge {
  attach(session: number): void;
  input(session: number, data: string): void;
  resize(session: number, columns: number, rows: number): void;
  onOutput(listener: (output: ChatOutput) => void): () => void;
}
