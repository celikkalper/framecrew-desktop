import type { Lang } from './strings';
import type { SetUp, Side } from './commands';

/** The AI tools that can run in the chat panel. Their own programs do the work and the sign-in; the app only shows them. */
export const chatTools = ['claude', 'antigravity'] as const;
export type ChatTool = (typeof chatTools)[number];
export const chatToolNames: Record<ChatTool, string> = { claude: 'Claude Code', antigravity: 'Antigravity' };
export const isChatTool = (value: unknown): value is ChatTool => chatTools.includes(value as ChatTool);

/** One chat of a tool. Several can run side by side, for example one for each channel. */
export interface ChatInfo {
  id: number;
  number: number;
  /** The channel of its job in the office, the one its last command named, or the one that was open when it began. */
  channel: string | null;
  /** Begun with the button on a channel's card: its commands name that channel, whatever is open on the screen. */
  own: boolean;
  running: boolean;
  /** Nothing moves on its screen: the tool has finished, asks something or waits for a timer of its own. */
  quiet: boolean;
  /** It waits for the user: the tool itself says so, or an approval of its job is open on the office screen. */
  asks: boolean;
}
/** Chats of one tool in one folder that may be open at once; each is a program of its own. */
export const mostChats = 5;

export interface ChatToolState {
  id: ChatTool;
  installed: boolean;
  /** 'command': the office has a command that prepares the folder for this tool. 'chat': the user asks for it in the chat. */
  setup: 'done' | 'command' | 'chat';
  /** All chats of the shown folder, in the order they were opened. */
  chats: ChatInfo[];
  /** The one that is shown; it stays readable after its end. */
  session: number | null;
  running: boolean;
  /** The office's own tools have arrived in this chat. A first message before that starts work the office knows nothing about. */
  connected: boolean;
}
export interface ChatState { /** The channel that is open on the office screen. */ channel: string | null; /** And what of it: YouTube, Instagram or TikTok. */ side: Side; open: boolean; tool: ChatTool; font: number; tools: ChatToolState[] }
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

/** A command that a button of the office page puts into the box of a chat. */
export interface ChatCommand { session: number; command: SetUp; channel: string | null; lang: Lang }

/** What the chat page gets besides the bridge of the app's own pages. */
export interface ChatBridge {
  attach(session: number): void;
  input(session: number, data: string): void;
  resize(session: number, columns: number, rows: number): void;
  /** The channel that a sent command named. */
  channel(session: number, channel: string): void;
  onOutput(listener: (output: ChatOutput) => void): () => void;
  onCommand(listener: (command: ChatCommand) => void): () => void;
}
