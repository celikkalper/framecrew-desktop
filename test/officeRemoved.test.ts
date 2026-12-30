import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import { deleteRemoved, readRemoved, restoreRemoved } from '../src/main/officeRemoved';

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

it('removed channels are listed, put back and deleted through the office', async () => {
  const seen: string[] = [];
  const channels = [{ slug: 'a', name: 'A', videoCount: 1, removedAt: null, bytes: 5 }];
  const ports = await office(200, { channels }, seen);
  expect(await readRemoved('C:/office', ports)).toEqual({ ok: true, folder: 'C:/office', channels });
  expect(await restoreRemoved(ports, 'a')).toBe('done');
  expect(await deleteRemoved(ports, '../b')).toBe('done');
  expect(seen).toEqual(['GET /channels/removed ', 'POST /channels/removed/a/restore ', 'DELETE /channels/removed/..%2Fb ']);
  close();
  expect(await restoreRemoved(await office(409, { error: 'taken' }), 'a')).toBe('taken');
  close();
  const old = await office(404, { error: 'Not found' });
  expect(await readRemoved('x', old)).toEqual({ ok: false, problem: 'old' });
  expect(await deleteRemoved(old, 'a')).toBe('failed');
  close();
  expect(await readRemoved('x', old)).toEqual({ ok: false, problem: 'closed' });
});
