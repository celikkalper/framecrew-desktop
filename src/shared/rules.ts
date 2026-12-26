/** What the office tells everybody ('general') or one agent, and what the user added. The office holds both; see its /rules. */
export interface RuleItem {
  id: string;
  name: Record<'tr' | 'en', string>;
  summary: Record<'tr' | 'en', string[]>;
  /** The whole built-in text; English, like all files of the office. */
  text: string;
  own: string;
}
export interface RuleBook { folder: string; limit: number; items: RuleItem[] }
/** 'old': this office does not know rules yet. */
export type RulesAnswer = { ok: true; book: RuleBook } | { ok: false; problem: 'closed' | 'old' };
export interface RuleChange { folder: string; id: string; text: string }

export const isRuleChange = (value: unknown): value is RuleChange => {
  const { folder, id, text } = (value ?? {}) as Partial<RuleChange>;
  return typeof folder === 'string' && typeof id === 'string' && typeof text === 'string';
};
