import type { RuleBook, RuleChange, RulesAnswer } from '../shared/rules';
import { ask, type Ports } from './officeProcess';

const addressOf = ({ server }: Ports) => `http://127.0.0.1:${server}/rules`;

export async function readRules(folder: string, ports: Ports): Promise<RulesAnswer> {
  try {
    const response = await ask(addressOf(ports));
    if (!response.ok) return { ok: false, problem: 'old' };
    const { limit, items } = await response.json() as RuleBook;
    return { ok: true, book: { folder, limit, items } };
  } catch { return { ok: false, problem: 'closed' }; }
}

/** An empty text goes back to the built-in rules alone. */
export async function saveRules({ id, text }: RuleChange, ports: Ports): Promise<boolean> {
  try { return (await ask(addressOf(ports), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, text }) })).ok; } catch { return false; }
}
