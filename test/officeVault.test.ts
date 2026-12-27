import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import { chooseVault, readVault } from '../src/main/officeVault';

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
const close = () => { server?.closeAllConnections(); server?.close(); server = undefined; };
afterEach(close);

it('the vault is read and changed through the office', async () => {
  const seen: string[] = [];
  const vault = { status: 'on', vault: 'F:/Notes', target: 'F:/Notes/Framecrew' };
  const ports = await office(200, vault, seen);
  expect(await readVault('C:/office', ports)).toEqual({ ok: true, folder: 'C:/office', vault });
  expect(await chooseVault(ports, 'F:/Notes', 'same')).toBe('saved');
  expect(await chooseVault(ports, null)).toBe('saved');
  expect(seen).toEqual(['GET /obsidian ', 'POST /obsidian {"vault":"F:/Notes","notes":"same"}', 'POST /obsidian {"vault":null}']);
});

it('the reason is passed on when the office refuses', async () => {
  for (const [status, error, expected] of [[409, 'taken', 'taken'], [400, 'notVault', 'notVault'], [404, 'Not found', 'failed']] as const) {
    expect(await chooseVault(await office(status, { error }), 'x')).toBe(expected);
    close();
  }
  const ports = await office(404, { error: 'Not found' });
  expect(await readVault('x', ports)).toEqual({ ok: false, problem: 'old' });
  close();
  expect(await readVault('x', ports)).toEqual({ ok: false, problem: 'closed' });
  expect(await chooseVault(ports, null)).toBe('failed');
});
