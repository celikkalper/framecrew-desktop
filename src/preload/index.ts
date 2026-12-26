import { contextBridge, ipcRenderer } from 'electron';
import type { AppState, DesktopBridge } from '../shared/appState';

const bridge: DesktopBridge = {
  getState: () => ipcRenderer.invoke('app:get'),
  onState: (listener) => {
    const receive = (_event: unknown, state: AppState) => listener(state);
    ipcRenderer.on('app:state', receive);
    return () => { ipcRenderer.off('app:state', receive); };
  },
  act: (action, value) => ipcRenderer.invoke('app:act', action, value),
};

// The office page is loaded into the same window and needs nothing from the app. The main process checks the caller as well.
if (!/^http:\/\/127\.0\.0\.1:/.test(location.origin)) contextBridge.exposeInMainWorld('desktop', bridge);
