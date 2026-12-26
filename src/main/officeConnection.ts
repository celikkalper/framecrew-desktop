import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ApprovalWatcher, watchOffice, type ApprovalChange } from './officeEvents';
import type { RunningOffice } from './officeProcess';

const tools: Record<string, string> = { claude: 'Claude', gemini: 'Gemini', antigravity: 'Antigravity', codex: 'Codex' };

/** The AI tool the folder is set up for and the folder's name, e.g. "Antigravity · channel-office". */
export function nameOf(folder: string): string {
  let tool: string | undefined;
  try { tool = tools[(JSON.parse(readFileSync(path.join(folder, 'workspace', 'office.config.json'), 'utf8')) as { platform?: string }).platform ?? '']; } catch { /* not set up yet */ }
  return [tool, path.basename(folder)].filter(Boolean).join(' · ');
}

interface Listeners {
  onOpen(connection: OfficeConnection): void;
  onLost(connection: OfficeConnection): void;
  onApprovals(connection: OfficeConnection, change: ApprovalChange): void;
}

/** One folder of the list. Every open office is followed, so an approval in the one that is not shown is noticed too. */
export class OfficeConnection {
  readonly approvals = new ApprovalWatcher();
  readonly name: string;
  office: RunningOffice | null = null;
  /** This app opened it, so it may close it when quitting. */
  startedHere = false;
  /** What the user last looked at in it. */
  address = '';
  private watch: ReturnType<typeof watchOffice>;

  constructor(readonly folder: string, listeners: Listeners) {
    this.name = nameOf(folder);
    this.watch = watchOffice(folder, {
      onOpen: (office) => { this.office = office; listeners.onOpen(this); },
      onMessage: (message) => listeners.onApprovals(this, this.approvals.apply(message)),
      onLost: () => { this.office = null; listeners.onLost(this); },
    });
  }

  /** Looks for the office at once, e.g. right after it was started. */
  look() { this.watch.now(); }
  stop() { this.watch.stop(); }
}
