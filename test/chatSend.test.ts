import { expect, it } from 'vitest';
import { clean, officeThere, send, startsWork, type ToolInput } from '../src/renderer/src/chatSend';

function tool(echo: (text: string) => string, first = '') {
  let screen = first;
  const written: string[] = [];
  const input: ToolInput = { screen: () => screen, lines: () => true, paste: (text) => { written.push(text); screen += echo(text); }, write: (data) => { written.push(data); } };
  return { input, written };
}

it('presses Enter after the tool has shown the text, also when it is wrapped', async () => {
  const { input, written } = tool((text) => `│ > ${text.slice(0, 8)} │\n│   ${text.slice(8)} │`);
  expect(await send(input, 'Yeni video hazırla, konusu çay')).toBe(true);
  expect(written).toEqual(['Yeni video hazırla, konusu çay', '\r']);
});

it('never presses Enter while the tool asks something', async () => {
  const { input, written } = tool(() => '', 'Do you want to proceed?\n❯ 1. Yes\n  2. No');
  expect(await send(input, 'Devam et', 300)).toBe(false);
  expect(written).toEqual(['Devam et']);
});

it('does not press Enter when a question takes the place of the text', async () => {
  let screen = '';
  const written: string[] = [];
  const input: ToolInput = { screen: () => screen, lines: () => true, paste: (text) => { screen = text; setTimeout(() => { screen = 'Do you want to proceed?'; }, 90); }, write: (data) => { written.push(data); } };
  expect(await send(input, 'Devam et', 400)).toBe(false);
  expect(written).toEqual([]);
});

it('does not take an older message for the new one', async () => {
  const { input, written } = tool(() => '', '> Devam et');
  expect(await send(input, 'Devam et', 300)).toBe(false);
  expect(written).not.toContain('\r');
});

it('knows how Claude Code shows a long paste', async () => {
  const { input, written } = tool(() => '> [Pasted text #1 +12 lines]');
  expect(await send(input, 'a\n'.repeat(12))).toBe(true);
  expect(written.at(-1)).toBe('\r');
});

it('gives one digit to a question without Enter', async () => {
  const { input, written } = tool(() => '', '❯ 1. Yes\n  2. No');
  expect(await send(input, '2')).toBe(true);
  expect(written).toEqual(['2']);
});

it('takes keys out of a text', () => {
  expect(clean('a\u001b[201~\rb\u0003', true)).toBe('a[201~\nb');
  expect(clean('bir\r\niki', false)).toBe('bir iki');
});

it('waits for the tools of the office, but not for ever', async () => {
  let there = false;
  setTimeout(() => { there = true; }, 150);
  expect(await officeThere(() => there, 2000, 0)).toBe(true);
  expect(await officeThere(() => false, 200, 0)).toBe(false);
  expect(['Yeni video', '/login', ' /mcp', '1', 'y'].map(startsWork)).toEqual([true, false, false, false, false]);
});
