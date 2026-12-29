/**
 * How a program in a terminal says that it works, waits for the user or is done: the Program Status Protocol, OSC 7501
 * (superlogical.com/rex/docs/build/program-status). Claude Code asks for it and then reports by itself.
 */
const sequence = /\x1b\]7501;([^\x07\x1b]*)(?:\x07|\x1b\\)/g;
const states = ['idle', 'working', 'done', 'blocked', 'error'];
export const statusReply = `\x1b]7501;?:states=${states.join(',')}:kinds=permission,question,auth\x1b\\`;
/** The longest report the protocol allows. */
const longest = 4096;

export class ProgramStatus {
  /** What each part of the program last said; '' is the program itself. */
  private records = new Map<string, string>();
  private rest = '';

  /** Reads new output. `asked`: the program wants to know whether its reports are read here. */
  read(data: string): { asked: boolean } {
    const text = this.rest + data;
    let asked = false;
    let end = 0;
    for (const match of text.matchAll(sequence)) {
      end = match.index + match[0].length;
      if (match[1] === '?') asked = true; else if (match[0].length <= longest) this.take(match[1]!);
    }
    // A sequence may arrive in two pieces.
    const open = text.indexOf('\x1b]7501;', end);
    const begun: string = open >= 0 ? text.slice(open) : /\x1b(?:\](?:7(?:5(?:0(?:1)?)?)?)?)?$/.exec(text.slice(end))?.[0] ?? '';
    this.rest = begun.length <= longest ? begun : '';
    return { asked };
  }

  /** The program cannot go on until the user answers. */
  get blocked() { return [...this.records.values()].includes('blocked'); }

  private take(report: string) {
    const pairs = new Map(report.split(':').filter((pair) => pair.includes('=')).map((pair): [string, string] => { const at = pair.indexOf('='); return [pair.slice(0, at).trim(), pair.slice(at + 1).trim()]; }));
    const id = pairs.get('id') ?? '';
    const state = pairs.get('state') ?? '';
    if (id.length > 128 || (pairs.has('id') && !/^[\w.+-]{1,32}(?:\/[\w.+-]{1,32})*$/.test(id))) return;
    if (state === 'clear') { for (const known of [...this.records.keys()]) if (!id || known === id || known.startsWith(`${id}/`)) this.records.delete(known); return; }
    if (!states.includes(state)) return;
    this.records.delete(id);
    this.records.set(id, state);
    if (this.records.size > 256) this.records.delete(this.records.keys().next().value!);
  }
}
