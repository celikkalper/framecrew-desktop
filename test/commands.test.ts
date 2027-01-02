import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { channelIn, commandGroups, forCard, forChannel, goOn, groupsFor, isSetUp, mainCommands, mainFor, setUpCommand, setupOffice, setUps, sideFrom, withCommand } from '../src/shared/commands';

const all = [setupOffice, goOn, ...commandGroups.flatMap(({ commands }) => commands)];
const of = (id: string) => [setupOffice, goOn, ...commandGroups.flatMap(({ commands }) => commands)].find((known) => known.id === id)!;

it('puts a command into the box and leaves room for a topic', () => {
  expect(withCommand('', of('video'), 'tr')).toBe('Yeni video');
  expect(withCommand('', of('short'), 'tr')).toBe('Yeni kısa video: ');
  expect(withCommand('Yeni video', of('video'), 'tr')).toBe('Yeni video');
});

it('takes the place of another command and keeps the own words', () => {
  expect(withCommand('Yeni kısa video: deniz feneri', of('script'), 'tr')).toBe('Yeni senaryo: deniz feneri');
  expect(withCommand('deniz feneri', of('short'), 'tr')).toBe('Yeni kısa video: deniz feneri');
  expect(withCommand('New video about tea', goOn, 'en')).toBe('Continue about tea');
  expect(withCommand('Yeni videolarım nerede', of('video'), 'tr')).toBe('Yeni video Yeni videolarım nerede');
});

it('names the channel that is open on the screen', () => {
  expect(withCommand('', of('video'), 'tr', 'Nutmeg & Nest')).toBe('Yeni video (kanal: Nutmeg & Nest)');
  expect(withCommand('', of('short'), 'en', 'Margin')).toBe('New short (channel: Margin): ');
  expect(withCommand('Yeni video (kanal: Margin) çay', of('short'), 'tr', 'Margin')).toBe('Yeni kısa video (kanal: Margin): çay');
  expect(withCommand('Yeni kısa video (kanal: Margin): çay', of('video'), 'tr', 'Margin')).toBe('Yeni video (kanal: Margin) çay');
  expect(withCommand('', goOn, 'tr', 'Margin')).toBe('Devam et');
  expect(withCommand('', of('newChannel'), 'tr', 'Margin')).toBe('Yeni kanal kur');
  expect(forChannel('Yeni video (kanal: Margin)', 'Tea (UK) $&', 'tr')).toBe('Yeni video (kanal: Tea UK $&)');
  expect(forChannel('own words', 'Tea', 'tr')).toBe('own words');
  expect(['', null].map((none) => forChannel('Yeni kısa video (kanal: Margin): çay', none, 'tr'))).toEqual(['Yeni kısa video: çay', 'Yeni kısa video (kanal: Margin): çay']);
  expect(['Yeni video (kanal: Nutmeg & Nest) çay', 'New video (channel: Tea)', 'Yeni video'].map(channelIn)).toEqual(['Nutmeg & Nest', 'Tea', null]);
});

it('has every command once, with words in both languages', () => {
  expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
  for (const lang of ['tr', 'en'] as const) expect(new Set(all.map(({ text }) => text[lang])).size).toBe(all.length);
  for (const { meaning } of all) expect(meaning.tr && meaning.en).toBeTruthy();
  for (const main of mainCommands) expect(all).toContain(main);
});

it('shows only what fits the side that is open in the office', () => {
  const ids = (told: unknown) => groupsFor(sideFrom(told)).flatMap(({ commands }) => commands.map(({ id }) => id));
  const main = (told: unknown) => mainFor(sideFrom(told)).map(({ id }) => id);
  // An older office tells nothing, and keeps all of it.
  for (const nothing of [undefined, '', 'cooking', 5]) { expect(ids(nothing)).toHaveLength(all.length - 2); expect(main(nothing)).toEqual(['video', 'short', 'goOn']); }
  expect(ids('youtube videos').join()).not.toMatch(/instagram|tiktok|post|fromVideo/);
  expect(ids('youtube videos')).toEqual(expect.arrayContaining(['video', 'newChannel', 'youtube', 'palette', 'settings']));
  expect(ids('instagram videos')).toContain('fromVideo');
  expect(ids('instagram')).not.toContain('fromVideo');
  expect(main('instagram')).toEqual(['post', 'short', 'goOn']);
  expect(main('tiktok videos')).toEqual(['tiktokPost', 'short', 'goOn']);
  expect(main('instagram tiktok')).toEqual(['instagram', 'tiktok', 'goOn']);
  for (const lang of ['tr', 'en'] as const) {
    const words = groupsFor(sideFrom('instagram tiktok')).flatMap(({ name, commands }) => [name[lang], ...commands.flatMap(({ text, meaning }) => [text[lang], meaning[lang]])]).join(' ');
    expect(words).not.toMatch(/youtube|shorts|kanal|channel/i);
  }
});

// The office lies next to this repository where both are developed.
const office = new URL('../../framecrew/CLAUDE.md', import.meta.url);
it.skipIf(!existsSync(office))('writes the commands as the office does', () => {
  const table = readFileSync(office, 'utf8');
  for (const { id, text } of all) if (id !== 'goOn') for (const words of [text.tr, text.en]) expect(table, words).toContain(words);
});

it('begins a chat of a channel card with the name of the channel', () => {
  const draft = forCard('Nutmeg & Nest', 'tr');
  expect(draft).toBe('(kanal: Nutmeg & Nest) ');
  expect(channelIn(`${draft}fikir bul`)).toBe('Nutmeg & Nest');
  expect(forChannel(draft, 'Margin', 'en')).toBe('(channel: Margin) ');
  expect(withCommand(draft, mainCommands[0]!, 'tr', 'Nutmeg & Nest')).toContain('Yeni video (kanal: Nutmeg & Nest)');
});

it('puts only known set-up commands of the office page into the box', () => {
  expect(setUps.map((id) => setUpCommand(id).text.tr)).toEqual(['Yeni kanal kur', "YouTube'u bağla", "Instagram'ı kur", "TikTok'u kur"]);
  expect(['instagram', 'video', 'rm -rf', '', undefined, 1].map(isSetUp)).toEqual([true, false, false, false, false, false]);
  expect(withCommand('', setUpCommand('instagram'), 'tr', 'Tea')).toBe("Instagram'ı kur (kanal: Tea)");
  expect(withCommand('', setUpCommand('instagram'), 'tr')).toBe("Instagram'ı kur");
  expect(withCommand('', setUpCommand('newChannel'), 'tr')).toBe('Yeni kanal kur');
});
