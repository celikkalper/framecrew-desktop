import { Menu, Tray, nativeImage, type MenuItemConstructorOptions } from 'electron';
import type { FolderInfo } from '../shared/appState';
import type { strings } from '../shared/strings';
import { mac } from './platform';
import { resource } from './resources';

export interface TrayActions { show(): void; showFolder(folder: string): void; settings(): void; openLog(): void; quit(): void }

/** The offices of the list, to switch between them; also used by the menu of the window. */
export const folderMenu = (folders: FolderInfo[], show: (folder: string) => void): MenuItemConstructorOptions[] => folders.map(({ folder, name, current, waiting }) => ({
  label: waiting ? `${name} (${waiting})` : name, toolTip: folder, type: 'radio', checked: current, click: () => show(folder),
}));

export class OfficeTray {
  private tray = new Tray(resource('tray.png'));

  constructor(private actions: TrayActions) {
    // On a Mac a click opens the menu.
    if (!mac) this.tray.on('click', () => this.actions.show());
  }

  update(text: (typeof strings)['tr'], folders: FolderInfo[]) {
    const waiting = folders.reduce((sum, folder) => sum + folder.waiting, 0);
    this.tray.setImage(nativeImage.createFromPath(resource(waiting ? 'tray-waiting.png' : 'tray.png')));
    this.tray.setToolTip(waiting ? text.trayWaiting(waiting) : text.trayIdle);
    this.tray.setContextMenu(Menu.buildFromTemplate([
      ...folderMenu(folders, this.actions.showFolder),
      ...(folders.length ? [{ type: 'separator' as const }] : []),
      { label: text.show, click: this.actions.show },
      { label: text.settings, click: this.actions.settings },
      { label: text.openLog, enabled: folders.length > 0, click: this.actions.openLog },
      { type: 'separator' },
      { label: text.quit, click: this.actions.quit },
    ]));
  }
}
