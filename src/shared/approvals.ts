/** 'old': this office does not know the setting yet. */
export type AutoApproveAnswer = { ok: true; folder: string; on: boolean } | { ok: false; problem: 'closed' | 'old' };
