import type { DesktopBridge } from '../../shared/appState';
import type { ChatBridge } from '../../shared/chat';
import type { MessageBridge } from '../../shared/message';

declare global {
  interface Window {
    desktop: DesktopBridge;
    /** Only on the chat page. */
    chat: ChatBridge;
    /** Only in a message window. */
    message: MessageBridge;
  }
}
