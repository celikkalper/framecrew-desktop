import type { DesktopBridge } from '../../shared/appState';
import type { ChatBridge } from '../../shared/chat';

declare global {
  interface Window {
    desktop: DesktopBridge;
    /** Only on the chat page. */
    chat: ChatBridge;
  }
}
