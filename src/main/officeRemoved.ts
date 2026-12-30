import type { RemovedAnswer, RemovedChannel, RemovedResult } from '../shared/removed';
import { ask, type Ports } from './officeProcess';

const addressOf = ({ server }: Ports) => `http://127.0.0.1:${server}/channels/removed`;
/** The office counts the size of every file, and deletes them one by one. */
const patience = (seconds: number) => ({ signal: AbortSignal.timeout(seconds * 1000) });

export async function readRemoved(folder: string, ports: Ports): Promise<RemovedAnswer> {
  try {
    const response = await ask(addressOf(ports), patience(30));
    return response.ok ? { ok: true, folder, channels: (await response.json() as { channels: RemovedChannel[] }).channels } : { ok: false, problem: 'old' };
  } catch { return { ok: false, problem: 'closed' }; }
}

const act = async (ports: Ports, path: string, method: string): Promise<RemovedResult> => {
  try {
    const response = await ask(`${addressOf(ports)}/${path}`, { method, ...patience(120) });
    if (response.ok) return 'done';
    const { error } = await response.json() as { error?: string };
    return error === 'inUse' || error === 'taken' ? error : 'failed';
  } catch { return 'failed'; }
};
export const restoreRemoved = (ports: Ports, slug: string) => act(ports, `${encodeURIComponent(slug)}/restore`, 'POST');
/** Deletes its files from the computer; only after the user said yes. */
export const deleteRemoved = (ports: Ports, slug: string) => act(ports, encodeURIComponent(slug), 'DELETE');
