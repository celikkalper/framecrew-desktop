import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeForUpdate, closeOffice, findOffice, isOfficeFolder, readPorts, startEnvironment, startOffice } from '../src/main/officeProcess';

let folder: string;
const servers: Server[] = [];
const write = (name: string, text: string) => { const file = path.join(folder, name); mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text); };
const listen = async (answer: (url: string) => { status?: number; body?: unknown }) => {
  const server = createServer((request, response) => { const { status = 200, body = {} } = answer(request.url ?? ''); response.writeHead(status); response.end(JSON.stringify(body)); });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return (server.address() as AddressInfo).port;
};

beforeEach(() => { folder = mkdtempSync(path.join(tmpdir(), 'office-')); });
afterEach(() => {
  for (const server of servers.splice(0)) { server.closeAllConnections(); server.close(); }
  rmSync(folder, { recursive: true, force: true });
});

describe('office folder', () => {
  it('is recognised by its name and start command', () => {
    expect(isOfficeFolder(folder)).toBe(false);
    write('package.json', '{"name":"framecrew"}');
    expect(isOfficeFolder(folder)).toBe(false);
    write('scripts/ensure-office.mjs', '');
    expect(isOfficeFolder(folder)).toBe(true);
    write('package.json', '{"name":"something-else"}');
    expect(isOfficeFolder(folder)).toBe(false);
  });
  it('uses the usual ports until the office saved others', () => {
    expect(readPorts(folder)).toEqual({ server: 5174, web: 5173 });
    write('workspace/.office/ports.json', '{"server":5184,"web":5183}');
    expect(readPorts(folder)).toEqual({ server: 5184, web: 5183 });
    write('workspace/.office/ports.json', '{"server":"x"}');
    expect(readPorts(folder)).toEqual({ server: 5174, web: 5173 });
  });
});

describe('open office', () => {
  it('is found only when it belongs to this folder', async () => {
    let root = folder;
    const web = await listen(() => ({}));
    const server = await listen(() => ({ body: { root, version: '1.23.1' } }));
    write('workspace/.office/ports.json', JSON.stringify({ server, web }));
    expect(await findOffice(folder)).toEqual({ ports: { server, web }, version: '1.23.1' });
    root = tmpdir();
    expect(await findOffice(folder)).toBeNull();
  });
  it('is closed with several jobs only by force', async () => {
    const server = await listen((url) => ({ status: url === '/shutdown?force=1' ? 200 : 409 }));
    expect(await closeOffice({ server, web: 1 }, false)).toBe('busy');
    expect(await closeOffice({ server, web: 1 }, true)).toBe('closed');
  });
  it('is gone before an update the user wants although chats work in it', async () => {
    const asked: string[] = [];
    const server = await listen((url) => {
      asked.push(url);
      if (url === '/shutdown?force=1') setTimeout(() => { for (const one of servers) { one.close(); one.closeAllConnections(); } }, 100);
      return { status: url === '/shutdown' ? 409 : 200 };
    });
    await closeForUpdate({ server, web: 1 }, 0);
    expect(asked[0]).toBe('/shutdown?force=1');
    await expect(fetch(`http://127.0.0.1:${server}/health`)).rejects.toThrow();
  });
});

describe('starting', () => {
  it('keeps the browser closed and passes the usual secrets folder on', () => {
    const env = startEnvironment({ PATH: 'x' });
    expect(env.BROWSER).toBe('none');
    expect(env.CHANNEL_OFFICE_SECRETS).toMatch(/\.channel-office$/);
    expect(startEnvironment({ CHANNEL_OFFICE_SECRETS: 'own' }).CHANNEL_OFFICE_SECRETS).toBe('own');
  });
  it('shows what the start command said when it fails', async () => {
    write('scripts/ensure-office.mjs', "console.log('No free port was found.'); process.exit(1);");
    const lines: string[] = [];
    const result = await startOffice(folder, (line) => lines.push(line));
    expect(result).toEqual({ ok: false, problem: 'failed', details: 'No free port was found.' });
    expect(lines).toContain('No free port was found.');
  });
});
