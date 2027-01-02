import { contextBridge, ipcRenderer } from 'electron';
import type { AppState, DesktopBridge } from '../shared/appState';
import type { ChatBridge, ChatCommand, ChatOutput } from '../shared/chat';
import type { MenuBridge, MenuLine } from '../shared/menu';
import type { MessageBridge } from '../shared/message';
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
  rulesUnsaved: (on) => ipcRenderer.send('rules:unsaved', on),
  getAutoApprove: () => ipcRenderer.invoke('autoApprove:get'),
  saveAutoApprove: (office, on) => ipcRenderer.invoke('autoApprove:save', office, on),
  getAi33: () => ipcRenderer.invoke('ai33:get'),
  changeAi33Key: (office) => ipcRenderer.invoke('ai33:key', office),
  getRemoved: () => ipcRenderer.invoke('removed:get'),
  restoreRemoved: (office, channel) => ipcRenderer.invoke('removed:restore', office, channel),
  deleteRemoved: (office, channel, name) => ipcRenderer.invoke('removed:delete', office, channel, name),
  getVault: () => ipcRenderer.invoke('vault:get'),
  chooseVault: (office) => ipcRenderer.invoke('vault:choose', office),
  leaveVault: (office) => ipcRenderer.invoke('vault:leave', office),
  openVault: (office) => ipcRenderer.invoke('vault:open', office),
};

const chat: ChatBridge = {
  attach: (session) => ipcRenderer.send('chat:attach', session),
  input: (session, data) => ipcRenderer.send('chat:input', session, data),
  resize: (session, columns, rows) => ipcRenderer.send('chat:resize', session, columns, rows),
  channel: (session, channel) => ipcRenderer.send('chat:channel', session, channel),
  onOutput: (listener) => {
    const receive = (_event: unknown, output: ChatOutput) => listener(output);
    ipcRenderer.on('chat:output', receive);
    return () => { ipcRenderer.off('chat:output', receive); };
  },
  onCommand: (listener) => {
    const receive = (_event: unknown, command: ChatCommand) => listener(command);
    ipcRenderer.on('chat:command', receive);
    return () => { ipcRenderer.off('chat:command', receive); };
  },
};

const message: MessageBridge = {
  get: () => ipcRenderer.invoke('message:get'),
  height: (pixels) => ipcRenderer.send('message:height', pixels),
  answer: (button) => ipcRenderer.send('message:answer', button),
};

const menu: MenuBridge = {
  onOpen: (listener) => {
    const receive = (_event: unknown, lines: MenuLine[]) => listener(lines);
    ipcRenderer.on('menu:open', receive);
    ipcRenderer.send('menu:ready');
    return () => { ipcRenderer.off('menu:open', receive); };
  },
  size: (width, height) => ipcRenderer.send('menu:size', width, height),
  pick: (index) => ipcRenderer.send('menu:pick', index),
};

// The office page is loaded into the same window. Its scripts get no bridge, only the app's buttons in their top row. The main process checks the caller as well.
if (/^http:\/\/127\.0\.0\.1:/.test(location.origin)) addOfficeBar();
else {
  contextBridge.exposeInMainWorld('desktop', bridge);
  if (location.hash === '#chat') contextBridge.exposeInMainWorld('chat', chat);
  if (location.hash === '#message') contextBridge.exposeInMainWorld('message', message);
  if (location.hash === '#menu' || location.hash === '#look') contextBridge.exposeInMainWorld('menu', menu);
}
