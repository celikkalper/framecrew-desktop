import type { Ai33Answer, Ai33Key } from '../shared/ai33';
import { ask, type Ports } from './officeProcess';

const addressOf = ({ server }: Ports) => `http://127.0.0.1:${server}/ai33`;

export async function readAi33(folder: string, ports: Ports): Promise<Ai33Answer> {
  try {
    const response = await ask(addressOf(ports), { signal: AbortSignal.timeout(8000) });
    return response.ok ? { ok: true, folder, key: await response.json() as Ai33Key } : { ok: false, problem: 'old' };
  } catch { return { ok: false, problem: 'closed' }; }
}

/** The page of the office where the user pastes a key. Only an address on this computer counts. */
export async function ai33KeyPage(ports: Ports): Promise<string | null> {
  try {
    const { page } = await (await ask(`${addressOf(ports)}/key`, { method: 'POST' })).json() as { page?: unknown };
    return typeof page === 'string' && /^http:\/\/127\.0\.0\.1:\d+\/[\w-]+$/.test(page) ? page : null;
  } catch { return null; }
}
