import type { AutoApproveAnswer } from '../shared/approvals';
import { ask, type Ports } from './officeProcess';

const addressOf = ({ server }: Ports) => `http://127.0.0.1:${server}/config`;

/** Whether the office lets the idea and the script of a video pass without a card. It decides itself what that covers. */
export async function readAutoApprove(folder: string, ports: Ports): Promise<AutoApproveAnswer> {
  try {
    const { autoApprove } = await (await ask(addressOf(ports))).json() as { autoApprove?: unknown };
    return typeof autoApprove === 'boolean' ? { ok: true, folder, on: autoApprove } : { ok: false, problem: 'old' };
  } catch { return { ok: false, problem: 'closed' }; }
}

export async function saveAutoApprove(ports: Ports, on: boolean): Promise<boolean> {
  try {
    const response = await ask(addressOf(ports), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ autoApprove: on }) });
    return response.ok && (await response.json() as { autoApprove?: unknown }).autoApprove === on;
  } catch { return false; }
}
