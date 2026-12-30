/** Channels taken off the shown office, as it tells them (its /channels/removed): their files wait until they are put back or deleted for good. */
export interface RemovedChannel { slug: string; name: string; videoCount: number; removedAt: number | null; bytes: number | null }
/** 'old': this office has no such list yet. */
export type RemovedAnswer = { ok: true; folder: string; channels: RemovedChannel[] } | { ok: false; problem: 'closed' | 'old' };
export type RemovedResult = 'done' | 'cancelled' | 'inUse' | 'taken' | 'failed';
