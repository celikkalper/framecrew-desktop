import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { readRules, saveRules } from '../src/main/officeRules';
import { latestForMac, latestVersion } from '../src/main/officeUpdater';
import { isRuleChange } from '../src/shared/rules';

let server: Server | undefined;
const office = async (status: number, body: unknown, seen: string[] = []) => {
  server = createServer(async (request, response) => {
    let sent = '';
    for await (const part of request) sent += part;
    seen.push(`${request.method} ${request.url} ${sent}`);
    response.writeHead(status);
    response.end(JSON.stringify(body));
  });
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve));
  return { server: (server.address() as AddressInfo).port, web: 1 };
};
afterEach(() => { server?.closeAllConnections(); server?.close(); server = undefined; });

describe('rules of the office', () => {
  it('are read and changed through the office', async () => {
    const seen: string[] = [];
    const ports = await office(200, { limit: 10, items: [] }, seen);
    expect(await readRules('C:/office', ports)).toEqual({ ok: true, book: { folder: 'C:/office', limit: 10, items: [] } });
    expect(await saveRules({ folder: 'C:/office', id: 'editor', text: 'Short' }, ports)).toBe(true);
    expect(seen).toEqual(['GET /rules ', 'POST /rules {"id":"editor","text":"Short"}']);
  });
  it('are missing in an older office and while it is closed', async () => {
    const ports = await office(404, { error: 'Not found' });
    expect(await readRules('x', ports)).toEqual({ ok: false, problem: 'old' });
    expect(await saveRules({ folder: 'x', id: 'editor', text: '' }, ports)).toBe(false);
    server!.close();
    server!.closeAllConnections();
    expect(await readRules('x', ports)).toEqual({ ok: false, problem: 'closed' });
  });
  it('take only a complete change', () => {
    expect([{ folder: 'x', id: 'y', text: '' }, { folder: 'x', id: 'y' }, null, 'x'].map(isRuleChange)).toEqual([true, false, false, false]);
  });
});

it('knows the newest office, or nothing when GitHub does not answer', async () => {
  const says = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;
  expect(await latestVersion('framecrew', says(200, { tag_name: 'v1.27.0' }))).toBe('1.27.0');
  expect(await latestVersion('framecrew', says(200, { tag_name: 'nightly' }))).toBeNull();
  expect(await latestVersion('framecrew', says(403, {}))).toBeNull();
  expect(await latestVersion('framecrew', () => Promise.reject(new Error('offline')))).toBeNull();
});

it('a Mac hears only of a version that has files for it', async () => {
  const release = (tag_name: string, file: string, draft = false) => ({ tag_name, draft, prerelease: false, assets: [{ name: file }] });
  const says = (body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body)));
  expect(await latestForMac(says([release('v0.9.0', 'a-mac-x64.dmg', true), release('v0.8.0', 'a.exe'), release('v0.7.2', 'a-mac-arm64.dmg'), release('v0.7.1', 'a-mac-x64.dmg'), release('v0.7.0', 'a-mac-x64.dmg')]), 'x64')).toBe('0.7.1');
  expect(await latestForMac(says([release('v0.8.0', 'a.exe'), release('v0.7.2', 'a-mac-arm64.dmg')]), 'x64')).toBeNull();
});
