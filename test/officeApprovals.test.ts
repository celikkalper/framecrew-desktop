import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import { readAutoApprove, saveAutoApprove } from '../src/main/officeApprovals';

let server: Server | undefined;
const office = async (config: Record<string, unknown>) => {
  server = createServer(async (request, response) => {
    let sent = '';
    for await (const part of request) sent += part;
    if (request.method === 'POST' && 'autoApprove' in config) Object.assign(config, JSON.parse(sent));
    response.end(JSON.stringify(config));
  });
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve));
  return { server: (server.address() as AddressInfo).port, web: 1 };
};
const close = () => { server?.closeAllConnections(); server?.close(); server = undefined; };
afterEach(close);

it('automatic approval is read and changed through the office', async () => {
  const ports = await office({ language: 'tr', autoApprove: false });
  expect(await readAutoApprove('C:/office', ports)).toEqual({ ok: true, folder: 'C:/office', on: false });
  expect(await saveAutoApprove(ports, true)).toBe(true);
  expect(await readAutoApprove('C:/office', ports)).toEqual({ ok: true, folder: 'C:/office', on: true });
});

it('an older office answers too, but does not know it', async () => {
  const ports = await office({ language: 'tr' });
  expect(await readAutoApprove('x', ports)).toEqual({ ok: false, problem: 'old' });
  expect(await saveAutoApprove(ports, true)).toBe(false);
  close();
  expect(await readAutoApprove('x', ports)).toEqual({ ok: false, problem: 'closed' });
  expect(await saveAutoApprove(ports, true)).toBe(false);
});
