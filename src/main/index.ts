import { Menu, Notification, app, dialog, ipcMain, shell, type BrowserWindow, type IpcMainEvent, type IpcMainInvokeEvent, type MenuItemConstructorOptions, type OpenDialogOptions } from 'electron';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { waitingUpdates, type Action, type AppState, type FolderInfo, type Requirements, type StartState } from '../shared/appState';
import { isSetUp, sideFrom, type SetUp } from '../shared/commands';
import { chatToolNames, chatTools, isChatFont, isChatTool, mostChats, type ChatCommand, type ChatInfo, type ChatState, type ChatTool } from '../shared/chat';
import { lookOf, withPalette } from '../shared/looks';
import { isPoint, isTheme, timeFor, type BarButton, type OfficeBar, type Point } from '../shared/officeBar';
import { isRuleChange, type RulesAnswer } from '../shared/rules';
import type { Ai33Answer } from '../shared/ai33';
import type { RemovedAnswer, RemovedResult } from '../shared/removed';
import type { VaultAnswer, VaultChoice } from '../shared/vault';
import { isLang, strings, type Lang } from '../shared/strings';
import { AppUpdater, appPage } from './appUpdater';
import { ChatSessions } from './chatSessions';
import { findTool, prepareAntigravity, setupOf, toolPages } from './chatTools';
import { lastLines } from './command';
import { ApprovalNotifications } from './notifications';
import { OfficeConnection } from './officeConnection';
import { ongoingWork } from './officeEvents';
import { downloadProgress, packageProgress, progressAt } from './installProgress';
import { downloadOffice, hasPackages, placeFor } from './officeInstaller';
import { closeForUpdate, closeOffice, isOfficeFolder, logFile, readLanguage, readSnapshot, samePath, saveLanguage, startOffice } from './officeProcess';
import type { AutoApproveAnswer } from '../shared/approvals';
import { readAutoApprove, saveAutoApprove } from './officeApprovals';
import { officeFiles } from './officeFiles';
import { readRules, saveRules } from './officeRules';
import type { MenuEntry } from './menuLayer';
import { ai33KeyPage, readAi33 } from './officeAi33';
import { deleteRemoved, readRemoved, restoreRemoved } from './officeRemoved';
import { chooseVault, readVault } from './officeVault';
import { showMessage, type MessageOptions } from './messageWindow';
import { isOlder, latestVersion, oldestOffice, renderingIn, updateOffice, versionOf } from './officeUpdater';
import { OfficeWindow } from './officeWindow';
import { bringForward, createWindow, isOwnPage, loadPage, ownPage, limitPermissions } from './pages';
import { MacUpdate, ownBundle } from './macUpdate';
import { mac } from './platform';
import { checkRequirements, downloadPages, refreshPath } from './requirements';
import { readSettings, saveSettings } from './settings';
import { OfficeTray, folderMenu } from './tray';

/** A restart of the office is mostly shorter than this; then the window just stays. */
const closedAfter = 6000;
/** How Windows starts the app at sign-in: only the icon next to the clock. A Mac says it itself (wasOpenedAtLogin). */
const loginArguments = ['--hidden'];

function run() {
  const settingsFile = path.join(app.getPath('userData'), 'settings.json');
  let settings = readSettings(settingsFile);
  const save = (change: Parameters<typeof saveSettings>[1]) => { settings = saveSettings(settingsFile, change); };

  const systemLang: Lang = app.getPreferredSystemLanguages()[0]?.toLowerCase().startsWith('tr') ? 'tr' : 'en';
  let start: StartState = { phase: 'choose' };
  let requirements: Requirements | null = null;
  /** An installation or update runs: nothing else may touch the folders. */
  let busy = false;
  let quitting = false;
  let asking = false;
  let lost: NodeJS.Timeout | undefined;
  let settingsWindow: BrowserWindow | null = null;
  /** Rules were typed on the settings page and not saved yet. */
  let unsavedRules = false;
  const connections = new Map<string, OfficeConnection>();

  const lang = () => settings.lang ?? systemLang;
  const text = () => strings[lang()];
  const time = () => timeFor(settings.theme, new Date().getHours());
  const current = () => (settings.officeFolder ? connections.get(settings.officeFolder) ?? null : null);

  const view = new OfficeWindow({ openSettings, hidden: process.argv.includes('--hidden') || (mac && app.getLoginItemSettings().wasOpenedAtLogin) });
  const notifications = new ApprovalNotifications((folder, jobId) => {
    view.bringForward();
    const connection = connections.get(folder);
    if (!connection || busy) return;
    connection.address = connection.approvals.addressOf(jobId);
    void showFolder(folder, true);
  });
  const tray = new OfficeTray({
    show: () => view.bringForward(), showFolder: (folder) => { view.bringForward(); void showFolder(folder); },
    settings: () => openSettings(), openLog: () => void openLog(), quit: () => void quit(),
  });
  // Kept here, otherwise it is garbage collected and its click is lost.
  let updateNotice: Notification | undefined;
  /** The Update button was pressed while the app's new version was still downloading. */
  let installWhenReady = false;
  const onMac = new MacUpdate(path.join(app.getPath('userData'), 'update'), ownBundle(process.execPath), mac ? process.getSystemVersion() : '');
  const updater = new AppUpdater(app.isPackaged, app.getVersion(), onMac, () => refresh(), (version) => {
    const ready = updater.state.status === 'ready';
    if (ready && installWhenReady && !busy) { installWhenReady = false; void installApp(true); return; }
    updateNotice = new Notification({ title: ready ? text().appReady(version) : text().appAvailable(version), body: ready ? text().appReadyHint : text().appAvailableHint });
    updateNotice.on('click', () => { view.bringForward(); void update(); });
    updateNotice.show();
  });

  const chats = new ChatSessions({ onOutput: (output) => { if (!quitting) view.chatPage.send('chat:output', output); }, onChange: () => refresh() });
  /** The channel that is open on the office screen. */
  let channel: string | null = null;
  let side = sideFrom(null);
  let programs = new Map<ChatTool, string | null>();
  const lookForTools = () => { programs = new Map(chatTools.map((tool) => [tool, findTool(tool)])); };
  /** The chat belongs to the shown office, so it is not there while none is chosen or a new one is being set up. */
  const chatShown = () => settings.chatOpen && current() !== null && !['choose', 'installing', 'preparing'].includes(start.phase);
  const infoOf = ({ id, number, channel: named, own, running, quiet, asks }: ChatInfo, waits: boolean): ChatInfo => ({ id, number, channel: named, own, running, quiet, asks: asks || waits });
  const chatState = (): ChatState => ({
    channel, side, open: chatShown(), tool: settings.chatTool, font: settings.chatFont,
    tools: chatTools.map((id) => {
      const folder = current()?.folder;
      const session = folder ? chats.of(folder, id) : null;
      return { id, installed: !!programs.get(id), setup: folder ? setupOf(id, folder) : 'done', chats: folder ? chats.all(folder, id).map((chat) => infoOf(chat, connections.get(folder)?.approvals.waitsFor(chat.client) ?? false)) : [], session: session?.id ?? null, running: session?.running ?? false, connected: !!session?.client };
    }),
  });
  const namesOf = (sessions: { tool: ChatTool; folder: string; channel: string | null }[]) => sessions.map(({ tool, folder, channel: named }) => [chatToolNames[tool], ...(named ? [named] : []), ...(connections.size > 1 ? [path.basename(folder)] : [])].join(' · ')).join(', ');

  const folderInfo = (): FolderInfo[] => [...connections.values()].map(({ folder, name, office, approvals }) => ({
    folder, name, current: folder === settings.officeFolder, open: office !== null, version: versionOf(folder), waiting: approvals.count, newVersion: approvals.newVersion,
  }));
  const appState = (): AppState => ({
    start, lang: lang(), theme: settings.theme, look: settings.look, time: time(), folder: settings.officeFolder, folders: folderInfo(), requirements, chat: chatState(),
    appVersion: app.getVersion(), appUpdate: updater.state, installed: app.isPackaged, chatAuto: settings.chatAuto,
    openAtLogin: app.isPackaged && app.getLoginItemSettings({ args: loginArguments }).openAtLogin,
  });
  const newOffice = () => current()?.approvals.newVersion ?? null;
  const updates = () => waitingUpdates(newOffice(), updater.state);
  const officeBar = (): OfficeBar => ({ labels: { chat: text().chat, files: text().files, look: text().appearance, settings: text().settings }, updates: updates(), updatesLabel: text().updatesReady(updates()), chatOpen: chatShown(), time: time(), look: `${settings.look.palette} ${settings.look.font}` });
  /** To the app's part of the office page; the page itself gets no messages. */
  const toOffice = (channel: 'office:bar' | 'office:lang', value: OfficeBar | Lang) => {
    if (view.showsOffice(view.page.getURL())) view.page.send(channel, value);
  };
  let menusFor = '';
  function refresh() {
    if (quitting) return;
    const state = appState();
    // Menus are made again only when something in them changed: an open one would close.
    const key = JSON.stringify([state.lang, state.folders, updates()]);
    if (key !== menusFor) { menusFor = key; tray.update(text(), state.folders); buildMenu(state.folders); }
    settingsWindow?.setTitle(text().settings);
    toOffice('office:bar', officeBar());
    view.setChat(state.chat.open, settings.chatWidth);
    for (const page of [view.page, view.chatPage, view.menu.page, view.look.page, settingsWindow?.webContents]) if (page && isOwnPage(page.getURL())) page.send('app:state', state);
  }
  const setStart = (next: StartState) => { start = next; refresh(); };
  const showStart = async (next: StartState) => { setStart(next); await view.showStart(); refresh(); };
  const progress = (line: string) => setStart({ ...start, progress: line });

  const front = () => (settingsWindow?.isFocused() ? settingsWindow : view.window);
  const tell = (options: MessageOptions, above = front()) => showMessage(above, options, text().ok);
  const pickFolder = async (options: OpenDialogOptions) => (await dialog.showOpenDialog(front(), { properties: ['openDirectory'], ...options })).filePaths[0];

  function connect(folder: string): OfficeConnection {
    const known = connections.get(folder);
    if (known) return known;
    const connection = new OfficeConnection(folder, {
      onOpen: (opened) => { if (opened === current() && !busy) void showCurrent(opened); refresh(); },
      onApprovals: (from, change) => { chats.meet(from.folder, from.approvals.clients, from.approvals.works); notifications.update(from.folder, change, text().approvalTitle, connections.size > 1 ? from.name : undefined); refresh(); },
      onLost: (closed) => {
        refresh();
        if (closed !== current()) return;
        clearTimeout(lost);
        lost = setTimeout(() => {
          if (closed !== current() || closed.office || busy) return;
          closed.address = view.addressIn(closed.folder) ?? closed.address;
          void showStart({ phase: 'closed' });
        }, closedAfter);
      },
    });
    connections.set(folder, connection);
    return connection;
  }

  async function showCurrent(connection: OfficeConnection) {
    if (!connection.office) return;
    clearTimeout(lost);
    setStart({ phase: 'open' });
    const { ports } = connection.office;
    const { address } = connection;
    connection.address = '';
    await view.showOffice(connection.folder, ports.web, address);
    const spoken = await readLanguage(ports);
    if (isLang(spoken) && connection === current()) { save({ lang: spoken }); refresh(); }
  }

  /** Shows a folder of the list: joins its office if it is open, or opens it. */
  async function showFolder(folder: string, keepAddress = false): Promise<void> {
    if (busy) return;
    const before = current();
    if (before && before.folder !== folder) before.address = view.addressIn(before.folder) ?? before.address;
    if (!isOfficeFolder(folder)) {
      save({ officeFolder: folder });
      return showStart({ phase: 'error', problem: 'notOffice' });
    }
    save({ officeFolder: folder, officeFolders: [...new Set([...settings.officeFolders, folder])] });
    const connection = connect(folder);
    if (before === connection && start.phase === 'open' && !keepAddress) return;
    if (connection.office) return showCurrent(connection);
    if (isOlder(versionOf(folder), oldestOffice)) {
      const { response } = await tell({ type: 'warning', message: text().oldOffice(versionOf(folder) ?? '', oldestOffice), buttons: [text().updateOffice, text().openAnyway], cancelId: 1 });
      if (response === 0) { await updateShownOffice(); return; }
    }
    const phase = hasPackages(folder) ? 'starting' : 'preparing';
    await showStart(phase === 'preparing' ? { phase, install: progressAt('web', 0) } : { phase });
    const shown = () => connection === current() && start.phase === phase;
    const installed = packageProgress(folder);
    const looking = phase === 'preparing' ? setInterval(() => {
      const install = installed();
      if (shown() && (install.percent !== start.install?.percent || install.step !== start.install.step)) setStart({ ...start, install });
    }, 500) : undefined;
    const result = await startOffice(folder, (line) => { if (shown()) progress(line); });
    clearInterval(looking);
    // The user went on to another folder meanwhile, or the office answered and is shown already.
    if (result.ok) { connection.startedHere ||= !result.wasOpen; connection.look(); }
    else if (connection === current() && !connection.office) {
      if (result.problem === 'noNode') requirements = await checkRequirements();
      await showStart({ phase: 'error', problem: result.problem, details: result.details });
    }
  }

  async function chooseFolder() {
    if (busy) return;
    const folder = await pickFolder({ title: text().chooseTitle, ...(settings.officeFolder ? { defaultPath: settings.officeFolder } : {}) });
    if (!folder) return;
    if (!isOfficeFolder(folder)) { await tell({ type: 'warning', message: text().notOffice }); return; }
    // The same folder may be written with other capitals.
    await showFolder(settings.officeFolders.find((known) => samePath(known, folder)) ?? folder);
  }

  async function installOffice() {
    if (busy) return;
    requirements = await checkRequirements();
    refresh();
    if (!requirements.node.ok || !requirements.git.ok) { await tell({ type: 'warning', message: text().needBoth }); return; }
    const chosen = await pickFolder({ title: text().installWhere, buttonLabel: text().installHere, defaultPath: app.getPath('documents'), properties: ['openDirectory', 'createDirectory'] });
    if (!chosen) return;
    const folder = placeFor(chosen);
    if (!folder) { await tell({ type: 'warning', message: text().placeTaken }); return; }
    if (busy) return;
    busy = true;
    await showStart({ phase: 'installing', install: progressAt('download', 0) });
    const { ok, details } = await downloadOffice(folder, (line) => setStart({ ...start, progress: line, install: downloadProgress(line) ?? start.install! }));
    busy = false;
    if (!ok) { await showStart({ phase: 'error', problem: 'installFailed', details }); return; }
    await showFolder(folder);
    if (start.phase !== 'error') void tell({ type: 'info', message: text().installedTitle, detail: text().installedText(folder) });
  }

  async function removeFolder(folder: string) {
    if (busy || folder === settings.officeFolder || !await mayEnd(chats.running(folder))) return;
    await chats.forget(folder);
    connections.get(folder)?.stop();
    connections.delete(folder);
    notifications.clear(folder);
    save({ officeFolders: settings.officeFolders.filter((known) => known !== folder) });
    refresh();
  }

  /** Asks before a running chat is closed. */
  async function mayEnd(running: Parameters<typeof namesOf>[0]) {
    if (!running.length) return true;
    const { response } = await tell({ type: 'question', message: text().replaceChat, detail: `${namesOf(running)}\n\n${text().replaceChatText}`, buttons: [text().endChat, text().cancel], defaultId: 1, cancelId: 1 });
    return response === 0;
  }

  function toggleChat() {
    if (!current()) return;
    save({ chatOpen: !settings.chatOpen });
    if (settings.chatOpen) lookForTools();
    refresh();
  }

  let openingChat = false;
  async function startChat(tool: ChatTool, resume: boolean, card: string | null = null, pressed = card !== null) {
    const folder = current()?.folder;
    if (busy || openingChat || !folder) return;
    openingChat = true;
    try {
      lookForTools();
      const file = programs.get(tool);
      if (!file) return refresh();
      const running = chats.all(folder, tool).filter((chat) => chat.running);
      // The last chat may be one that still runs, and two programs must not write into the same one.
      if (pressed && running.length >= mostChats) { await tell({ type: 'info', message: text().chatsFull(mostChats) }); return; }
      if (running.length >= mostChats || (resume && running.length)) return;
      if (setupOf(tool, folder) === 'command') {
        const { response } = await tell({ type: 'question', message: text().toolSetupTitle, detail: `${text().toolSetupText}\n\n${folder}`, buttons: [text().toolSetupYes, text().cancel], defaultId: 0, cancelId: 1 });
        if (response !== 0) return;
        const { code, output } = await prepareAntigravity(folder);
        if (code !== 0) { await tell({ type: 'warning', message: text().toolSetupFailed, detail: lastLines(output, 12) }); return; }
      }
      chats.start(folder, tool, file, { resume, auto: tool === 'claude' && settings.chatAuto }, connections.get(folder)?.approvals.clients.map(({ id }) => id), card ?? channel, card !== null);
      view.chatPage.focus();
    } catch (error) { await tell({ type: 'warning', message: text().chatFailed, detail: error instanceof Error ? error.message : String(error) }); }
    finally { openingChat = false; refresh(); }
  }

  /** The button on a channel's card: the chat of that channel, or a new one. Without a channel it is one in which nothing was sent yet. */
  async function chatFor(name: string | null, command: SetUp | null = null) {
    const folder = current()?.folder;
    if (!folder) return;
    if (!settings.chatOpen) save({ chatOpen: true });
    const tool = settings.chatTool;
    const shown = chats.of(folder, tool);
    const open = name ? chats.all(folder, tool).find((chat) => chat.running && chat.channel === name) : shown?.running && shown.fresh ? shown : undefined;
    if (open) chats.show(open.id); else await startChat(tool, false, name, true);
    const chat = open ?? chats.of(folder, tool);
    // A chat that did not begin leaves the one before it, which has nothing to do with this.
    if (command && chat?.running && (open || chat !== shown)) view.chatPage.send('chat:command', { session: chat.id, command, channel: name, lang: lang() } satisfies ChatCommand);
    refresh();
    view.chatPage.focus();
  }

  async function endChat(id: unknown) {
    const chat = chats.find(id);
    if (!chat || (chat.running && !await mayEnd([chat]))) return;
    await chats.close(id);
    refresh();
  }

  /** Renders of all listed folders; an update waits for them. */
  const rendering = () => settings.officeFolders.map(renderingIn).find((video) => video !== null) ?? null;
  const workIn = async ({ office }: OfficeConnection) => (office ? ongoingWork(await readSnapshot(office.ports)) : []);
  const listed = (work: (string | null)[]) => work.map((title) => `• ${title ?? text().untitledJob}`).join('\n');

  /** Asks when work goes on in it, then runs the office's own update, which also brings the agent files. `next` is said below its report. */
  async function updateShownOffice(next = ''): Promise<boolean> {
    const folder = settings.officeFolder;
    const connection = current();
    if (busy || !folder || !connection) return false;
    const video = renderingIn(folder);
    if (video) { await tell({ type: 'info', message: text().renderRuns(video) }); return false; }
    const work = await workIn(connection).catch(() => []);
    if (work.length) {
      const { response } = await tell({ type: 'question', message: text().updateDuringWork, detail: listed(work), buttons: [text().updateAnyway, text().cancel], defaultId: 1, cancelId: 1 });
      if (response !== 0 || busy) return false;
    }
    busy = true;
    connection.address = view.addressIn(folder) ?? connection.address;
    bringForward(view.window);
    await showStart({ phase: 'updating' });
    // Said yes to that already: the update must not ask to finish the chats first.
    if (work.length && connection.office) await closeForUpdate(connection.office.ports);
    const { ok, report } = await updateOffice(folder, progress);
    busy = false;
    connection.look();
    await showFolder(folder, true);
    // The office shows its new version now; the settings would only stand in front of it.
    if (ok && !unsavedRules) settingsWindow?.destroy();
    await tell({ type: ok ? 'info' : 'warning', message: ok ? text().updateDone : text().updateStopped, detail: [report, ok ? next : ''].filter(Boolean).join('\n\n') });
    return ok;
  }

  /** Closes the app and opens it in its new version. Asked before, unless that was just done. */
  async function installApp(asks: boolean) {
    const video = rendering();
    if (video) { await tell({ type: 'info', message: text().renderRuns(video) }); return; }
    if (asks) {
      const { response } = await tell({ type: 'question', message: text().appReady(updater.state.version ?? ''), detail: [text().appReadyText, chatNote()].filter(Boolean).join('\n\n'), buttons: [text().restartNow, text().later], cancelId: 1 });
      if (response !== 0) return;
    }
    if (busy || quitting) return;
    await prepareToLeave();
    updater.install();
  }
  const chatNote = () => (chats.running().length ? text().chatStops(namesOf(chats.running())) : '');

  let updating = false;
  /** The Update button: looks for new versions of the shown office and of this app, then brings first the office and then the app up to date. */
  async function update() {
    if (busy || updating) return;
    updating = true;
    try {
      const folder = current()?.folder;
      const [latest] = await Promise.all([folder ? latestVersion() : null, updater.check()]);
      const officeNow = folder ? versionOf(folder) : null;
      const found = latest ?? newOffice();
      const office = found && isOlder(officeNow, found) ? found : null;
      const { status, version = '' } = updater.state;
      const download = status === 'available';
      const appComes = status === 'ready' || status === 'downloading' || download;
      const versions = [text().appVersion(app.getVersion()), ...(officeNow ? [text().officeVersion(officeNow)] : [])].join(' · ');
      if (!office && !appComes) {
        const unknown = status === 'failed' || (folder !== undefined && !found);
        await tell({ type: unknown ? 'warning' : 'info', message: unknown ? text().updateFailed : text().allCurrent, detail: [versions, status === 'unavailable' ? text().onlyInstalled : ''].filter(Boolean).join('\n\n') });
        return;
      }
      const video = rendering();
      if (video) { await tell({ type: 'info', message: text().renderRuns(video) }); return; }
      const steps = [office ? `${text().officeVersion(officeNow ?? '')} → ${office}` : '', appComes ? `${text().appVersion(app.getVersion())} → ${version}` : ''].filter(Boolean).join('\n');
      const { response } = await tell({ type: 'question', message: text().updateQuestion, detail: [steps, office ? text().updateOfficeNote : '', download ? text().appDownloadText : appComes ? text().appReadyText : '', appComes && !download ? chatNote() : ''].filter(Boolean).join('\n\n'), buttons: [download && !office ? text().openDownload : text().update, text().cancel], defaultId: 0, cancelId: 1 });
      if (response !== 0 || busy) return;
      if (office && !await updateShownOffice(appComes ? text().appNext : '')) return;
      if (download) return void await shell.openExternal(appPage(version));
      if (updater.state.status === 'ready') return void await installApp(false);
      if (updater.state.status !== 'downloading') return;
      installWhenReady = true;
      await tell({ type: 'info', message: text().appDownloading(version, updater.state.percent ?? 0) });
    } finally { updating = false; }
  }

  async function openLog() {
    const file = settings.officeFolder ? logFile(settings.officeFolder) : null;
    if (file && existsSync(file)) await shell.openPath(file);
  }

  function openSettings() {
    if (settingsWindow) return bringForward(settingsWindow);
    const window = createWindow({ width: 760, height: 760, minWidth: 400, minHeight: 400, title: text().settings, maximizable: false }, isOwnPage);
    settingsWindow = window;
    if (!mac) window.setMenu(null);
    window.on('page-title-updated', (event) => event.preventDefault());
    // Not 'ready-to-show': it does not come while the main window holds two pages.
    window.webContents.once('dom-ready', () => window.show());
    window.on('closed', () => { settingsWindow = null; unsavedRules = false; });
    void loadPage(window.webContents, `${ownPage}#settings`);
  }

  const prepareToLeave = async () => {
    quitting = true;
    clearTimeout(lost);
    updater.stop();
    for (const connection of connections.values()) connection.stop();
    await chats.end();
  };
  const leave = async () => { await prepareToLeave(); updater.installOnQuit(rendering() === null); app.quit(); };

  /** Asks about the office only when work is going on. Otherwise offices this app opened are closed, and one that was open already is left alone. `confirm` asks in any case, but never twice. */
  async function quit(confirm = false) {
    if (asking || quitting) return;
    asking = true;
    try {
      if (chats.running().length) {
        view.bringForward();
        const { response } = await tell({ type: 'question', message: text().quitWithChat, detail: text().quitWithChatText(namesOf(chats.running())), buttons: [text().quitAnyway, text().cancel], defaultId: 1, cancelId: 1 });
        if (response !== 0) return;
        confirm = false;
      }
      const sure = async () => !confirm || (await tell({ type: 'question', message: text().closeQuestion, detail: text().closeText, buttons: [text().closeApp, text().cancel], defaultId: 0, cancelId: 1 })).response === 0;
      if (busy || start.phase === 'starting' || start.phase === 'preparing') {
        const { response } = await tell({ type: 'warning', message: text().stillBusy, buttons: [text().wait, text().quitAnyway], defaultId: 0, cancelId: 0 });
        if (response === 0) return;
        return leave();
      }
      const offices = [...connections.values()].filter((connection) => connection.office && (connection.startedHere || connection === current()));
      let work: (string | null)[];
      // If it cannot be told whether work goes on, the offices stay open.
      try { work = (await Promise.all(offices.map(workIn))).flat(); } catch { return (await sure()) ? leave() : undefined; }
      if (!work.length) {
        if (!await sure()) return;
        await Promise.all(offices.filter(({ startedHere }) => startedHere).map(({ office }) => closeOffice(office!.ports, false)));
        return leave();
      }
      view.bringForward();
      const { response } = await tell({
        type: 'question', title: text().quitTitle, message: text().quitQuestion, detail: text().quitText(listed(work)),
        buttons: [text().keepOffice, text().closeOffice, text().cancel], defaultId: 0, cancelId: 2,
      }, view.window);
      if (response === 2) return;
      if (response === 1) await Promise.all(offices.map(({ office }) => (office ? closeOffice(office.ports, true) : null)));
      await leave();
    } finally { asking = false; }
  }

  /** Of the office; the window holds two pages, so the menu roles for this do not know which one is meant. */
  const zoom = (step: number) => view.page.setZoomLevel(step ? view.page.getZoomLevel() + step : 0);
  const quitItem = (): MenuItemConstructorOptions => ({ label: text().quit, accelerator: 'CmdOrCtrl+Q', click: () => void quit() });
  const officesMenu = (folders: FolderInfo[]): MenuItemConstructorOptions[] => [
    ...folderMenu(folders, (folder) => void showFolder(folder)),
    ...(folders.length ? [{ type: 'separator' as const }] : []),
    { label: text().addFolder, click: () => void chooseFolder() },
    { label: text().openLog, enabled: folders.length > 0, click: () => void openLog() },
    { type: 'separator' },
    { label: text().view, submenu: [
      { label: text().reload, accelerator: 'F5', click: () => view.page.reload() },
      { type: 'separator' },
      { label: text().zoomIn, accelerator: 'CmdOrCtrl+Plus', click: () => zoom(0.5) }, { label: text().zoomOut, accelerator: 'CmdOrCtrl+-', click: () => zoom(-0.5) }, { label: text().zoomReset, accelerator: 'CmdOrCtrl+0', click: () => zoom(0) },
      { type: 'separator' },
      { label: text().fullScreen, role: 'togglefullscreen' },
    ] },
    // On a Mac it is in the menu of the app.
    ...(mac ? [] : [{ type: 'separator' as const }, quitItem()]),
  ];
  /** The finished videos and the channels of the shown office, to open their folders in Explorer or Finder. */
  async function openFilesMenu(at: Point) {
    const office = current()?.folder;
    if (!office) return;
    const { channels, videos } = await officeFiles(office);
    const item = ({ name, folder }: { name: string; folder: string }): MenuEntry => ({ kind: 'item', label: name, click: () => void shell.openPath(folder) });
    const part = (label: string, none: string, folders: typeof channels): MenuEntry[] => [{ kind: 'title', label }, ...(folders.length ? folders.map(item) : [{ kind: 'item' as const, label: none, disabled: true }]), { kind: 'line' }];
    const factor = view.page.getZoomFactor();
    view.menu.show([...part(text().lastVideos, text().noVideos, videos), ...part(text().channels, text().noChannels, channels), item({ name: text().officeFolder, folder: office })], { x: at.x * factor, y: at.y * factor }, view.page);
  }

  /** Mostly not visible, since the same buttons are in the page; it carries the shortcuts, and is shown when they could not be placed. */
  function buildMenu(folders: FolderInfo[]) {
    const settingsItem: MenuItemConstructorOptions = { label: updates() ? `${text().settings} (${updates()})` : text().settings, accelerator: 'CmdOrCtrl+,', click: openSettings };
    if (mac) {
      const t = text();
      const line = { type: 'separator' as const };
      // Copy and paste work on a Mac only through a menu that has them.
      Menu.setApplicationMenu(Menu.buildFromTemplate([
        { label: app.name, submenu: [settingsItem, line, { label: t.hideApp, role: 'hide' }, { label: t.hideOthers, role: 'hideOthers' }, line, quitItem()] },
        { label: t.edit, submenu: [{ label: t.undo, role: 'undo' }, { label: t.redo, role: 'redo' }, line, { label: t.cut, role: 'cut' }, { label: t.copy, role: 'copy' }, { label: t.paste, role: 'paste' }, { label: t.selectAll, role: 'selectAll' }] },
        { label: t.office, submenu: [{ label: t.chat, enabled: folders.length > 0, click: toggleChat }, { label: t.files, enabled: folders.length > 0, click: () => void openFilesMenu({ x: 0, y: 0 }) }, line, ...officesMenu(folders)] },
        { label: t.window, submenu: [{ label: t.minimize, role: 'minimize' }, { label: t.closeWindow, role: 'close' }] },
      ]));
      return;
    }
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      // Without a submenu it is a button on the bar.
      { label: text().chat, enabled: folders.length > 0, click: toggleChat },
      { label: text().files, enabled: folders.length > 0, click: () => void openFilesMenu({ x: 0, y: 0 }) },
      settingsItem,
      { label: text().offices, submenu: officesMenu(folders) },
    ]));
  }

  const isListed = (value: unknown): value is string => typeof value === 'string' && settings.officeFolders.includes(value);
  const actions: Record<Action, (value: unknown) => unknown> = {
    chooseFolder, installOffice, openLog, update,
    startOffice: () => (settings.officeFolder ? showFolder(settings.officeFolder, true) : undefined),
    checkRequirements: async () => { requirements = await checkRequirements(); refresh(); },
    getNode: () => shell.openExternal(downloadPages.getNode),
    getGit: () => shell.openExternal(downloadPages.getGit),
    showFolder: (value) => (isListed(value) ? showFolder(value) : undefined),
    removeFolder: (value) => (isListed(value) ? removeFolder(value) : undefined),
    openSettings,
    reloadOffice: () => view.page.reload(),
    zoomOffice: (value) => { if (value === 0 || value === 0.5 || value === -0.5) zoom(value); },
    fullScreen: () => { view.bringForward(); view.window.setFullScreen(!view.window.isFullScreen()); },
    // The office on the window changes with it, as with the switch it had in its top row.
    setLang: async (value) => {
      if (!isLang(value)) return;
      save({ lang: value });
      refresh();
      const office = current()?.office;
      if (office) await saveLanguage(office.ports, value);
      toOffice('office:lang', value);
    },
    setTheme: (value) => { if (isTheme(value)) { save({ theme: value }); refresh(); } },
    setPalette: (value) => { save({ look: withPalette(settings.look, lookOf({ palette: value }).palette) }); refresh(); },
    setFont: (value) => { save({ look: lookOf({ ...settings.look, font: value }) }); refresh(); },
    closeChat: () => { if (settings.chatOpen) toggleChat(); },
    openChat: (value) => { chats.show(value); refresh(); view.chatPage.focus(); },
    endChat: (value) => endChat(value),
    showChat: (value) => { if (isChatTool(value)) { save({ chatTool: value }); refresh(); } },
    newChat: (value) => (isChatTool(value) ? startChat(value, false) : undefined),
    continueChat: (value) => (isChatTool(value) ? startChat(value, true) : undefined),
    checkTools: async () => { await refreshPath(); lookForTools(); refresh(); },
    toolPage: (value) => (isChatTool(value) ? shell.openExternal(toolPages[value]) : undefined),
    chatWidth: (value) => { if (typeof value === 'number' && value > 0 && value < 10_000) { save({ chatWidth: Math.round(value) }); refresh(); } },
    chatFont: (value) => { if (isChatFont(value)) { save({ chatFont: value }); refresh(); } },
    setChatAuto: (value) => { if (typeof value === 'boolean') { save({ chatAuto: value }); refresh(); } },
    setOpenAtLogin: (value) => {
      if (app.isPackaged && typeof value === 'boolean') app.setLoginItemSettings({ openAtLogin: value, args: loginArguments });
      refresh();
    },
  };
  ipcMain.handle('app:get', (event) => (isOwnPage(event.senderFrame?.url) ? appState() : null));
  ipcMain.handle('app:act', async (event, action: unknown, value: unknown) => {
    if (isOwnPage(event.senderFrame?.url) && typeof action === 'string' && Object.hasOwn(actions, action)) await actions[action as Action](value);
  });

  const noRules: RulesAnswer = { ok: false, problem: 'closed' };
  ipcMain.handle('rules:get', (event) => {
    const connection = current();
    return isOwnPage(event.senderFrame?.url) && connection?.office ? readRules(connection.folder, connection.office.ports) : noRules;
  });
  ipcMain.handle('rules:save', async (event, change: unknown) => {
    if (!isOwnPage(event.senderFrame?.url) || !isRuleChange(change)) return 'failed';
    if (!change.text.trim()) {
      const { response } = await tell({ type: 'question', message: text().rulesResetTitle, detail: text().rulesResetText, buttons: [text().rulesReset, text().cancel], defaultId: 1, cancelId: 1 });
      if (response !== 0) return 'cancelled';
    }
    // Another office may be shown by now: its rules are not the ones that were changed.
    const connection = current();
    return connection?.office && connection.folder === change.folder && await saveRules(change, connection.office.ports) ? 'saved' : 'failed';
  });

  ipcMain.on('rules:unsaved', (event, on: unknown) => { if (isOwnPage(event.senderFrame?.url)) unsavedRules = on === true; });

  const noVault: VaultAnswer = { ok: false, problem: 'closed' };
  /** The shown office, if it is open and still the one the settings page means. */
  const officeOf = (event: IpcMainInvokeEvent, folder: unknown) => {
    const connection = current();
    return isOwnPage(event.senderFrame?.url) && connection?.office && connection.folder === folder ? connection.office : null;
  };
  ipcMain.handle('autoApprove:get', (event): Promise<AutoApproveAnswer> | AutoApproveAnswer => {
    const connection = current();
    return isOwnPage(event.senderFrame?.url) && connection?.office ? readAutoApprove(connection.folder, connection.office.ports) : { ok: false, problem: 'closed' };
  });
  ipcMain.handle('autoApprove:save', (event, folder: unknown, on: unknown) => {
    const office = officeOf(event, folder);
    return office !== null && typeof on === 'boolean' && saveAutoApprove(office.ports, on);
  });
  ipcMain.handle('ai33:get', (event): Promise<Ai33Answer> | Ai33Answer => {
    const connection = current();
    return isOwnPage(event.senderFrame?.url) && connection?.office ? readAi33(connection.folder, connection.office.ports) : { ok: false, problem: 'closed' };
  });
  ipcMain.handle('ai33:key', async (event, folder: unknown) => {
    const office = officeOf(event, folder);
    const page = office && await ai33KeyPage(office.ports);
    if (page) await shell.openExternal(page);
    return Boolean(page);
  });
  ipcMain.handle('removed:get', (event): Promise<RemovedAnswer> | RemovedAnswer => {
    const connection = current();
    return isOwnPage(event.senderFrame?.url) && connection?.office ? readRemoved(connection.folder, connection.office.ports) : { ok: false, problem: 'closed' };
  });
  ipcMain.handle('removed:restore', (event, folder: unknown, slug: unknown): Promise<RemovedResult> | RemovedResult => {
    const office = officeOf(event, folder);
    return office && typeof slug === 'string' && slug ? restoreRemoved(office.ports, slug) : 'failed';
  });
  ipcMain.handle('removed:delete', async (event, folder: unknown, slug: unknown, name: unknown): Promise<RemovedResult> => {
    if (!officeOf(event, folder) || typeof slug !== 'string' || !slug || typeof name !== 'string') return 'failed';
    const { response } = await tell({ type: 'warning', message: text().removedDeleteAsk(name.slice(0, 80)), detail: text().removedDeleteText, buttons: [text().removedDelete, text().cancel], defaultId: 1, cancelId: 1 });
    if (response !== 0) return 'cancelled';
    const office = officeOf(event, folder);
    return office ? deleteRemoved(office.ports, slug) : 'failed';
  });
  ipcMain.handle('vault:get', (event) => {
    const connection = current();
    return isOwnPage(event.senderFrame?.url) && connection?.office ? readVault(connection.folder, connection.office.ports) : noVault;
  });
  ipcMain.handle('vault:choose', async (event, folder: unknown): Promise<VaultChoice> => {
    if (!officeOf(event, folder)) return 'failed';
    const vault = await pickFolder({ title: text().vaultTitle });
    if (!vault) return 'cancelled';
    const save = async (notes?: 'same' | 'separate') => {
      const office = officeOf(event, folder);
      return office ? chooseVault(office.ports, vault, notes) : 'failed';
    };
    let result = await save();
    if (result === 'taken') {
      const { response } = await tell({ type: 'question', message: text().vaultTaken, detail: text().vaultTakenText, buttons: [text().vaultSeparate, text().vaultSame, text().cancel], defaultId: 0, cancelId: 2 });
      if (response === 2) return 'cancelled';
      result = await save(response === 1 ? 'same' : 'separate');
    }
    if (result === 'notVault') { await tell({ type: 'warning', message: text().notVault, detail: text().notVaultText }); return 'cancelled'; }
    return result === 'saved' ? 'saved' : 'failed';
  });
  ipcMain.handle('vault:leave', async (event, folder: unknown): Promise<VaultChoice> => {
    if (!officeOf(event, folder)) return 'failed';
    const { response } = await tell({ type: 'question', message: text().vaultLeaveTitle, detail: text().vaultLeaveText, buttons: [text().vaultLeave, text().cancel], defaultId: 1, cancelId: 1 });
    if (response !== 0) return 'cancelled';
    const office = officeOf(event, folder);
    return office && await chooseVault(office.ports, null) === 'saved' ? 'saved' : 'failed';
  });
  ipcMain.handle('vault:open', async (event, folder: unknown) => {
    const office = officeOf(event, folder);
    const answer = office && await readVault(folder as string, office.ports);
    if (answer?.ok && answer.vault.target) await shell.openPath(answer.vault.target);
  });

  // From the app's own part of the office page. It can only press the app's buttons.
  const fromOffice = ({ sender, senderFrame }: IpcMainEvent | IpcMainInvokeEvent) => sender === view.page && senderFrame?.parent === null && view.showsOffice(senderFrame.url);
  const openLook = (at: Point) => { const factor = view.page.getZoomFactor(); view.look.show([], { x: at.x * factor, y: at.y * factor }, view.page); };
  const presses: Record<BarButton, (at: Point) => void> = { chat: toggleChat, files: (at) => void openFilesMenu(at), look: openLook, settings: openSettings };
  ipcMain.handle('office:bar', (event) => (fromOffice(event) ? officeBar() : null));
  ipcMain.on('office:channel', (event, name: unknown, told: unknown) => {
    if (!fromOffice(event) || typeof name !== 'string') return;
    side = sideFrom(told);
    channel = name.slice(0, 80) || null;
    const folder = current()?.folder;
    // The calendar and the statistics tell of no place: what was open before them still counts.
    if (folder && (channel || side.places.length)) chats.follow(folder, channel);
    refresh();
  });
  ipcMain.on('office:chat', (event, name: unknown, command: unknown) => {
    if (!fromOffice(event) || typeof name !== 'string') return;
    const asked = isSetUp(command) ? command : null;
    if (name || asked) void chatFor(name.slice(0, 80) || null, asked);
  });
  ipcMain.on('office:placed', (event) => { if (fromOffice(event)) view.barPlaced(); });
  ipcMain.on('office:press', (event, name: unknown, at: unknown) => {
    if (fromOffice(event) && typeof name === 'string' && Object.hasOwn(presses, name) && isPoint(at)) presses[name as BarButton](at);
  });

  // Keys and sizes for a running chat, from the chat page alone.
  const fromChat = ({ sender, senderFrame }: IpcMainEvent) => sender === view.chatPage && isOwnPage(senderFrame?.url);
  ipcMain.on('chat:attach', (event, session: unknown) => { if (fromChat(event)) chats.attach(session); });
  ipcMain.on('chat:input', (event, session: unknown, data: unknown) => { if (fromChat(event)) chats.input(session, data); });
  ipcMain.on('chat:channel', (event, session: unknown, named: unknown) => { if (fromChat(event)) chats.setChannel(session, named); });
  ipcMain.on('chat:resize', (event, session: unknown, columns: unknown, rows: unknown) => { if (fromChat(event)) chats.resize(session, columns, rows); });
  view.chatPage.on('context-menu', (_event, { selectionText, x, y }) => view.menu.show([
    { kind: 'item', label: text().copy, disabled: selectionText === '', click: () => view.chatPage.copy() },
    { kind: 'item', label: text().paste, click: () => view.chatPage.paste() },
  ], { x: x + view.chatLeft, y }, view.chatPage));

  view.window.on('close', (event) => {
    if (quitting) return;
    event.preventDefault();
    // On a Mac a closed window leaves its app open, and the yellow button has the Dock.
    if (mac) view.hide(); else void quit(true);
  });
  if (!mac) view.window.on('minimize', () => {
    view.hide();
    if (settings.trayHintShown) return;
    new Notification({ title: text().inTrayTitle, body: text().inTrayText }).show();
    save({ trayHintShown: true });
  });
  // Windows is shutting down or the user signs out: no questions, no hiding.
  view.window.on('query-session-end', () => { quitting = true; });
  app.on('second-instance', () => view.bringForward());
  // A click on the icon in the Dock.
  app.on('activate', () => view.bringForward());
  app.on('before-quit', (event) => { if (!quitting) { event.preventDefault(); void quit(); } });
  limitPermissions(view.page);

  for (const folder of settings.officeFolders) if (isOfficeFolder(folder)) connect(folder);
  lookForTools();
  refresh();
  updater.start();
  if (settings.officeFolder) void showFolder(settings.officeFolder);
  else {
    void showStart({ phase: 'choose' });
    void actions.checkRequirements(undefined);
  }
}

// Windows shows notifications only for a known app; without an installer that is the Electron program itself.
app.setAppUserModelId(app.isPackaged ? 'com.celikkalper.framecrew-desktop' : process.execPath);
if (!app.requestSingleInstanceLock()) app.quit();
else void app.whenReady().then(() => (mac ? refreshPath() : undefined)).then(run);
