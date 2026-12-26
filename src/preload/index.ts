import { contextBridge, ipcRenderer } from 'electron';
import type { AppState, DesktopBridge } from '../shared/appState';
import { addOfficeBar } from './officeBar';

const bridge: DesktopBridge = {
  getState: () => ipcRenderer.invoke('app:get'),
  onState: (listener) => {
    const receive = (_event: unknown, state: AppState) => listener(state);
    ipcRenderer.on('app:state', receive);
    return () => { ipcRenderer.off('app:state', receive); };
  },
  act: (action, value) => ipcRenderer.invoke('app:act', action, value),
};

// The office page is loaded into the same window. Its scripts get no bridge, only the app's buttons in their top row. The main process checks the caller as well.
if (/^http:\/\/127\.0\.0\.1:/.test(location.origin)) addOfficeBar();
else contextBridge.exposeInMainWorld('desktop', bridge);
