import { firstLook } from '../src/shared/looks';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { isAddressOf, opensInBrowser } from '../src/main/addresses';
import { timeFor } from '../src/shared/officeBar';
import { readSettings, saveSettings } from '../src/main/settings';

let dir: string;
beforeEach(() => { dir = mkdtempSync(path.join(tmpdir(), 'settings-')); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));

it('keeps the other settings when one changes', () => {
  const file = path.join(dir, 'settings.json');
  saveSettings(file, { officeFolder: 'C:/office' });
  saveSettings(file, { trayHintShown: true });
  expect(readSettings(file)).toEqual({ officeFolder: 'C:/office', officeFolders: ['C:/office'], lang: null, theme: 'auto', look: firstLook, chatOpen: false, chatWidth: 560, chatFont: 13, chatTool: 'claude', chatAuto: false, trayHintShown: true });
  expect(readdirSync(dir)).toEqual(['settings.json']);
});
it('takes over the one folder of the first trial, and drops what is not a setting', () => {
  const file = path.join(dir, 'settings.json');
  writeFileSync(file, '{"officeFolder":"C:/a","officeFolders":["C:/b",5],"lang":"de","theme":"pink"}');
  expect(readSettings(file)).toEqual({ officeFolder: 'C:/a', officeFolders: ['C:/b', 'C:/a'], lang: null, theme: 'auto', look: firstLook, chatOpen: false, chatWidth: 560, chatFont: 13, chatTool: 'claude', chatAuto: false, trayHintShown: false });
});
it('starts fresh from a broken file', () => {
  const file = path.join(dir, 'settings.json');
  writeFileSync(file, '{"officeFolder": 5');
  expect(readSettings(file)).toEqual({ officeFolder: null, officeFolders: [], lang: null, theme: 'auto', look: firstLook, chatOpen: false, chatWidth: 560, chatFont: 13, chatTool: 'claude', chatAuto: false, trayHintShown: false });
});
it('follows the clock unless a theme was chosen', () => {
  expect([6, 7, 18, 19].map((hour) => timeFor('auto', hour))).toEqual(['night', 'day', 'day', 'night']);
  expect(timeFor('night', 12)).toBe('night');
});
it('lets the window open only the office address', () => {
  const office = 'http://127.0.0.1:5173';
  expect(isAddressOf(`${office}/#job=1`, office)).toBe(true);
  expect(isAddressOf('http://127.0.0.1:5174/', office)).toBe(false);
  expect(isAddressOf('http://127.0.0.1:5173.example.com/', office)).toBe(false);
  expect(isAddressOf(office, null)).toBe(false);
});
it('hands only web links to the browser', () => {
  expect(opensInBrowser('https://youtube.com')).toBe(true);
  expect(opensInBrowser('file:///C:/Windows/System32/calc.exe')).toBe(false);
  expect(opensInBrowser('ms-settings:privacy')).toBe(false);
});
