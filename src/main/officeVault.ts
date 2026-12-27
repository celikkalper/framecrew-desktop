import type { Vault, VaultAnswer } from '../shared/vault';
import { ask, type Ports } from './officeProcess';

const addressOf = ({ server }: Ports) => `http://127.0.0.1:${server}/obsidian`;

export async function readVault(folder: string, ports: Ports): Promise<VaultAnswer> {
  try {
    const response = await ask(addressOf(ports));
    return response.ok ? { ok: true, folder, vault: await response.json() as Vault } : { ok: false, problem: 'old' };
  } catch { return { ok: false, problem: 'closed' }; }
}

/** Null turns it off. 'taken': the vault already holds notes of an office, so `notes` has to say whether to go on with them. The first sync is part of the answer. */
export async function chooseVault(ports: Ports, vault: string | null, notes?: 'same' | 'separate'): Promise<'saved' | 'taken' | 'notVault' | 'failed'> {
  try {
    const response = await ask(addressOf(ports), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ vault, notes }), signal: AbortSignal.timeout(30_000) });
    if (response.ok) return 'saved';
    const { error } = await response.json() as { error?: string };
    return error === 'taken' || error === 'notVault' ? error : 'failed';
  } catch { return 'failed'; }
}
