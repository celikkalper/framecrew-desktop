import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import { ai33KeyPage, readAi33 } from '../src/main/officeAi33';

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

it('tells whether an ai33 key is saved, and opens only a page of this computer', async () => {
  const key = { chosen: true, saved: true, accepted: true, credits: 12 };
  expect(await readAi33('C:/office', await office(200, key))).toEqual({ ok: true, folder: 'C:/office', key });
  close();
  const old = await office(404, { error: 'Not found' });
  expect(await readAi33('x', old)).toEqual({ ok: false, problem: 'old' });
  expect(await ai33KeyPage(old)).toBeNull();
  close();
  expect(await readAi33('x', old)).toEqual({ ok: false, problem: 'closed' });
  for (const [page, opened] of [['http://127.0.0.1:5000/a-B_9', true], ['http://127.0.0.1.evil.example/a', false], ['file:///C:/x', false], [undefined, false]] as const) {
    const seen: string[] = [];
    expect(await ai33KeyPage(await office(200, { page }, seen))).toBe(opened ? page : null);
    expect(seen).toEqual(['POST /ai33/key ']);
    close();
  }
});
