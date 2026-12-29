import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chatFont, isChatFont, isChatTool, type ChatTool } from '../shared/chat';
import { lookOf, type Look } from '../shared/looks';
import { isTheme, type Theme } from '../shared/officeBar';
import { isLang, type Lang } from '../shared/strings';

export interface Settings {
  /** The office shown last. */
  officeFolder: string | null;
  officeFolders: string[];
  /** The language of the office shown last, or the one chosen here. */
  lang: Lang | null;
  theme: Theme;
  look: Look;
  chatOpen: boolean;
  chatWidth: number;
  chatFont: number;
  /** The tool shown last in the chat panel. */
  chatTool: ChatTool;
  /** Chats with Claude Code start in its auto mode. */
  chatAuto: boolean;
  /** The user was told once that closing the window leaves the app in the tray. */
  trayHintShown: boolean;
}

export function readSettings(file: string): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {};
  try { saved = (JSON.parse(readFileSync(file, 'utf8')) as typeof saved | null) ?? {}; } catch { /* first start, or a broken file */ }
  const officeFolder = typeof saved.officeFolder === 'string' ? saved.officeFolder : null;
  const listed = Array.isArray(saved.officeFolders) ? saved.officeFolders.filter((folder): folder is string => typeof folder === 'string') : [];
  return {
    officeFolder,
    // The first trial knew one folder only.
    officeFolders: [...new Set(officeFolder && !listed.includes(officeFolder) ? [...listed, officeFolder] : listed)],
    lang: isLang(saved.lang) ? saved.lang : null,
    theme: isTheme(saved.theme) ? saved.theme : 'auto',
    look: lookOf(saved.look),
    chatOpen: saved.chatOpen === true,
    chatWidth: typeof saved.chatWidth === 'number' && Number.isFinite(saved.chatWidth) ? saved.chatWidth : 560,
    chatFont: isChatFont(saved.chatFont) ? saved.chatFont : chatFont.normal,
    chatTool: isChatTool(saved.chatTool) ? saved.chatTool : 'claude',
    chatAuto: saved.chatAuto === true,
    trayHintShown: saved.trayHintShown === true,
  };
}

export function saveSettings(file: string, change: Partial<Settings>): Settings {
  const next = { ...readSettings(file), ...change };
  mkdirSync(path.dirname(file), { recursive: true });
  // Written beside it first: a crash in between never leaves half a file.
  writeFileSync(`${file}.new`, `${JSON.stringify(next, null, 2)}\n`);
  renameSync(`${file}.new`, file);
  return next;
}
