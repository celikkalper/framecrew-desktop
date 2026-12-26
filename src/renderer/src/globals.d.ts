import type { DesktopBridge } from '../../shared/appState';

declare global {
  interface Window { desktop: DesktopBridge }
}
