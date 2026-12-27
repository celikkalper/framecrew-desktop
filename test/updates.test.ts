import { expect, test } from 'vitest';
import { waitingUpdates } from '../src/shared/appState';

test('Settings counts a newer office and an app version that is ready', () => {
  expect(waitingUpdates(null, { status: 'current' })).toBe(0);
  expect(waitingUpdates('1.29.0', { status: 'failed' })).toBe(1);
  expect(waitingUpdates(null, { status: 'ready', version: '0.5.0' })).toBe(1);
  expect(waitingUpdates('1.29.0', { status: 'ready', version: '0.5.0' })).toBe(2);
});
test('a new version to download on a Mac is counted too', () => {
  expect(waitingUpdates(null, { status: 'available', version: '0.6.0' })).toBe(1);
});
test('a version that is still downloading cannot be installed yet and is not counted', () => {
  expect(waitingUpdates(null, { status: 'downloading', version: '0.5.0', percent: 40 })).toBe(0);
});
