import { contextBridge, ipcRenderer } from 'electron';
import type { AppState, DesktopBridge } from '../shared/appState';
import type { ChatBridge, ChatOutput, ChatTool } from '../shared/chat';
import { addOfficeBar } from './officeBar';

const bridge: DesktopBridge = {
  getState: () => ipcRenderer.invoke('app:get'),
  onState: (listener) => {
    const receive = (_event: unknown, state: AppState) => listener(state);
    ipcRenderer.on('app:state', receive);
    return () => { ipcRenderer.off('app:state', receive); };
  },
  act: (action, value) => ipcRenderer.invoke('app:act', action, value),
  getRules: () => ipcRenderer.invoke('rules:get'),
  saveRules: (change) => ipcRenderer.invoke('rules:save', change),
};

const chat: ChatBridge = {
  attach: (session) => ipcRenderer.send('chat:attach', session),
  input: (session, data) => ipcRenderer.send('chat:input', session, data),
  resize: (session, columns, rows) => ipcRenderer.send('chat:resize', session, columns, rows),
  onCommand: (listener) => {
    const receive = (_event: unknown, tool: ChatTool, command: string) => listener(tool, command);
    ipcRenderer.on('chat:command', receive);
    return () => { ipcRenderer.off('chat:command', receive); };
  },
  onOutput: (listener) => {
    const receive = (_event: unknown, output: ChatOutput) => listener(output);
    ipcRenderer.on('chat:output', receive);
    return () => { ipcRenderer.off('chat:output', receive); };
  },
};

// The office page is loaded into the same window. Its scripts get no bridge, only the app's buttons in their top row. The main process checks the caller as well.
if (/^http:\/\/127\.0\.0\.1:/.test(location.origin)) addOfficeBar();
else {
  contextBridge.exposeInMainWorld('desktop', bridge);
  if (location.hash === '#chat') contextBridge.exposeInMainWorld('chat', chat);
}
