/** The ai33 key of the user, as the office tells it (its /ai33): never the key itself. `accepted` is null when ai33 could not be asked. */
export interface Ai33Key { chosen: boolean; saved: boolean; accepted: boolean | null; credits: number | null }
/** 'old': this office cannot be asked yet. */
export type Ai33Answer = { ok: true; folder: string; key: Ai33Key } | { ok: false; problem: 'closed' | 'old' };
