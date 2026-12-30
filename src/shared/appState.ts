import type { AutoApproveAnswer } from './approvals';
import type { ChatState } from './chat';
import type { Look } from './looks';
import type { Theme, TimeOfDay } from './officeBar';
import type { RemovedAnswer, RemovedResult } from './removed';
import type { RuleChange, RulesAnswer } from './rules';
import type { Lang } from './strings';
import type { Ai33Answer } from './ai33';
import type { VaultAnswer, VaultChoice } from './vault';

export interface Requirements { node: { ok: boolean; version: string | null }; git: { ok: boolean; version: string | null } }

export type InstallStep = 'download' | 'web' | 'server' | 'render' | 'styles' | 'open';
export interface InstallProgress { step: InstallStep; percent: number }

/** What the start screen shows while the office itself is not on the window. */
export interface StartState {
  /** 'installing' downloads the office, 'preparing' is its first start, which installs its packages. */
  phase: 'choose' | 'installing' | 'preparing' | 'starting' | 'updating' | 'open' | 'closed' | 'error';
  /** The latest line of the running command, e.g. that packages are being installed. */
  progress?: string;
  /** How far the installation of a new office is. */
  install?: InstallProgress;
  problem?: 'notOffice' | 'noNode' | 'failed' | 'installFailed';
  /** The end of the output or of office.log. */
  details?: string;
}

export interface FolderInfo { folder: string; name: string; current: boolean; open: boolean; version: string | null; waiting: number; newVersion: string | null }
/** 'available': on a Mac where the app cannot replace itself, so the user downloads the new version. */
export interface AppUpdate { status: 'unavailable' | 'idle' | 'checking' | 'current' | 'downloading' | 'ready' | 'available' | 'failed'; version?: string; percent?: number }
/** The number on Settings: a newer office and an app version that is ready to install or download. */
export const waitingUpdates = (newOffice: string | null, app: AppUpdate) => Number(newOffice !== null) + Number(app.status === 'ready' || app.status === 'available');

export interface AppState {
  start: StartState;
  lang: Lang;
  theme: Theme;
  look: Look;
  /** What the theme means now. */
  time: TimeOfDay;
  folder: string | null;
  folders: FolderInfo[];
  requirements: Requirements | null;
  chat: ChatState;
  appVersion: string;
  appUpdate: AppUpdate;
  chatAuto: boolean;
  openAtLogin: boolean;
  /** Only the installed app can start with the computer. */
  installed: boolean;
}

/** Everything the app's own pages may ask for. The value is checked in the main process. */
export type Action =
  | 'chooseFolder' | 'installOffice' | 'startOffice' | 'openLog' | 'checkRequirements' | 'getNode' | 'getGit'
  | 'showFolder' | 'removeFolder' | 'update' | 'setLang' | 'setTheme' | 'setPalette' | 'setFont' | 'openSettings' | 'reloadOffice' | 'zoomOffice' | 'fullScreen' | 'setOpenAtLogin'
  | 'closeChat' | 'showChat' | 'newChat' | 'openChat' | 'endChat' | 'continueChat' | 'checkTools' | 'toolPage' | 'chatWidth' | 'chatFont' | 'setChatAuto';

/** The narrow bridge of the app's own pages; the office page gets nothing. */
export interface DesktopBridge {
  getState(): Promise<AppState>;
  onState(listener: (state: AppState) => void): () => void;
  act(action: Action, value?: string | boolean | number): Promise<void>;
  /** The rules of the shown office. */
  getRules(): Promise<RulesAnswer>;
  saveRules(change: RuleChange): Promise<'saved' | 'failed' | 'cancelled'>;
  /** Tells whether rules were typed and not saved yet: then the settings stay open after an update. */
  rulesUnsaved(on: boolean): void;
  /** Whether idea and script pass by themselves in the shown office. */
  getAutoApprove(): Promise<AutoApproveAnswer>;
  saveAutoApprove(office: string, on: boolean): Promise<boolean>;
  /** The ai33 key: whether one is saved, and the page in the browser where another one is pasted. */
  getAi33(): Promise<Ai33Answer>;
  changeAi33Key(office: string): Promise<boolean>;
  /** The channels taken off the shown office. Deleting asks in a window of the main process. */
  getRemoved(): Promise<RemovedAnswer>;
  restoreRemoved(office: string, channel: string): Promise<RemovedResult>;
  deleteRemoved(office: string, channel: string, name: string): Promise<RemovedResult>;
  /** The Obsidian vault of the shown office. A change names the office it is meant for; the folder is picked in a dialog of the main process. */
  getVault(): Promise<VaultAnswer>;
  chooseVault(office: string): Promise<VaultChoice>;
  leaveVault(office: string): Promise<VaultChoice>;
  openVault(office: string): Promise<void>;
}
