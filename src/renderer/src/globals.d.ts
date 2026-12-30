import type { DesktopBridge } from '../../shared/appState';
import type { ChatBridge } from '../../shared/chat';
import type { MenuBridge } from '../../shared/menu';
import type { MessageBridge } from '../../shared/message';

declare global {
  interface Window {
    desktop: DesktopBridge;
    /** Only on the chat page. */
    chat: ChatBridge;
    /** Only in a message window. */
    message: MessageBridge;
    /** Only on the menu's page. */
    menu: MenuBridge;
  }
}
