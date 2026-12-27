/** The Obsidian vault of an office. The office holds it and does the syncing; see its /obsidian. 'away': the folder is not there now, 'manual': only when the chat syncs. */
export interface Vault { status: 'off' | 'on' | 'away' | 'manual'; vault: string | null; target: string | null }
/** 'old': this office cannot be asked for its vault yet. */
export type VaultAnswer = { ok: true; folder: string; vault: Vault } | { ok: false; problem: 'closed' | 'old' };
export type VaultChoice = 'saved' | 'failed' | 'cancelled';
