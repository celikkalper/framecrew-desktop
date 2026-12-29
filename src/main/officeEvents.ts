import { findOffice, type RunningOffice } from './officeProcess';

const lobbyId = 'lobby';
/** The office screen's tab for work without a channel. */
const generalTab = '-';

export interface OfficeEvent { type: string; title?: string; agentId?: string; phase?: string; video?: string; approvalId?: string; approval?: { id: string; title: string } }
interface JobInfo { id: string; channel: string | null; connected?: boolean; /** From office 1.36.5 on. */ clientId?: string | null; channelName?: string | null }
export interface Snapshot { type: 'snapshot'; jobs: (JobInfo & { events: OfficeEvent[] })[]; lobby: OfficeEvent[]; clients?: Client[]; newVersion?: string | null }
/** A chat that has the office's tools. */
export interface Client { id: string; platform: string | null; /** The chat of this app it runs in, from office 1.36.5 on. */ chat?: string }
/** What a chat works on. */
export interface Work { job: string; client: string; channel: string }
export type LiveMessage =
  | Snapshot
  | { type: 'event'; jobId: string; event: OfficeEvent }
  | { type: 'job'; job: JobInfo }
  | { type: 'closed'; jobId: string }
  | { type: 'office'; newVersion?: string | null }
  | { type: 'clients'; clients?: Client[] };

export interface WaitingApproval { id: string; jobId: string; title: string; jobTitle: string | null }
export interface ApprovalChange { added: WaitingApproval[]; removed: string[] }

const workOf = ({ id, clientId, channel, channelName }: JobInfo): Work | null => (clientId && channel ? { job: id, client: clientId, channel: channelName || channel } : null);

/** Follows the live messages of the office and knows which approvals wait. */
export class ApprovalWatcher {
  private jobs = new Map<string, { channel: string | null; client: string | null; title: string | null; work: Work | null }>();
  private waiting = new Map<string, WaitingApproval>();
  private started = false;

  /** A newer version of the office, as the office itself found out. */
  newVersion: string | null = null;

  clients: Client[] = [];

  /** Which chat works on which channel, the newest job last. */
  get works() { return [...this.jobs.values()].flatMap(({ work }) => work ?? []); }

  get count() { return this.waiting.size; }

  /** Whether a job of this chat waits for the user's approval. */
  waitsFor(client: string | null) { return client !== null && [...this.waiting.values()].some(({ jobId }) => this.jobs.get(jobId)?.client === client); }

  /** What changed for the user. Cards that already waited when the app came are counted, not announced. */
  apply(message: LiveMessage): ApprovalChange {
    const before = new Map(this.waiting);
    let announce = true;
    if (message.type === 'snapshot' || message.type === 'office') this.newVersion = message.newVersion ?? null;
    if (message.type === 'snapshot' || message.type === 'clients') this.clients = message.clients ?? [];
    switch (message.type) {
      case 'snapshot':
        announce = this.started;
        this.started = true;
        this.jobs.clear();
        this.waiting.clear();
        for (const event of message.lobby) this.follow(lobbyId, event);
        for (const job of message.jobs) {
          this.jobs.set(job.id, { channel: job.channel, client: job.clientId ?? null, title: null, work: workOf(job) });
          for (const event of job.events) this.follow(job.id, event);
        }
        break;
      case 'event': this.follow(message.jobId, message.event); break;
      case 'job': this.jobs.set(message.job.id, { channel: message.job.channel, client: message.job.clientId ?? null, title: this.jobs.get(message.job.id)?.title ?? null, work: workOf(message.job) }); break;
      case 'closed':
        this.jobs.delete(message.jobId);
        this.drop(message.jobId);
        break;
      default: break;
    }
    return {
      added: announce ? [...this.waiting.values()].filter(({ id }) => !before.has(id)) : [],
      removed: [...before.keys()].filter((id) => !this.waiting.has(id)),
    };
  }

  /** The part of the office address after # that shows this job. */
  addressOf(jobId: string): string {
    if (jobId === lobbyId) return new URLSearchParams({ channel: generalTab }).toString();
    return new URLSearchParams({ channel: this.jobs.get(jobId)?.channel ?? generalTab, job: jobId }).toString();
  }

  private drop(jobId: string) { for (const [id, approval] of this.waiting) if (approval.jobId === jobId) this.waiting.delete(id); }

  private follow(jobId: string, event: OfficeEvent) {
    const job = this.jobs.get(jobId);
    if (event.type === 'job.started') this.drop(jobId);
    if ((event.type === 'job.started' || event.type === 'job.renamed') && job) job.title = event.title ?? job.title;
    if (event.type === 'approval.requested' && event.approval) this.waiting.set(event.approval.id, { id: event.approval.id, jobId, title: event.approval.title, jobTitle: job?.title ?? null });
    if ((event.type === 'approval.decided' || event.type === 'approval.closed') && event.approvalId) this.waiting.delete(event.approvalId);
  }
}

const rendering = (events: OfficeEvent[]) => {
  const last = events.findLast((event) => event.type === 'render.progress');
  return last && ['waiting', 'bundle', 'frames', 'finishing'].includes(last.phase ?? '') ? last : null;
};
const agentAtWork = (events: OfficeEvent[]) => {
  const working = new Set<string>();
  for (const { type, agentId } of events) {
    if (!agentId) continue;
    if (type === 'agent.started') working.add(agentId);
    if (type === 'agent.finished' || type === 'agent.failed') working.delete(agentId);
  }
  return working.size > 0;
};

/**
 * Titles of the work going on right now: a chat is connected to it, an agent works or a video renders.
 * An unfinished job whose chat was closed days ago is not work in progress.
 */
export function ongoingWork(snapshot: Snapshot): (string | null)[] {
  const work = snapshot.jobs
    .filter(({ events, connected }) => rendering(events) || (!events.some((event) => event.type === 'job.finished') && (connected || agentAtWork(events))))
    .map(({ events }) => events.findLast((event) => event.type === 'job.started' || event.type === 'job.renamed')?.title ?? null);
  const loose = rendering(snapshot.lobby);
  return loose ? [...work, loose.video ? `Render: ${loose.video}` : 'Render'] : work;
}

interface Listeners { onOpen(office: RunningOffice): void; onMessage(message: LiveMessage): void; onLost(): void }

/** Stays connected to the office of one folder and finds it again after a restart, also on another address. `now` looks at once instead of at the next try. */
export function watchOffice(folder: string, { onOpen, onMessage, onLost }: Listeners, retryMs = 2000): { stop(): void; now(): void } {
  let stopped = false;
  let socket: WebSocket | null = null;
  let retry: NodeJS.Timeout | undefined;

  let looking = false;
  const connect = async () => {
    if (looking || socket) return;
    looking = true;
    clearTimeout(retry);
    const office = await findOffice(folder);
    looking = false;
    if (stopped) return;
    if (!office) { retry = setTimeout(connect, retryMs); return; }
    let opened = false;
    socket = new WebSocket(`ws://127.0.0.1:${office.ports.server}/live`);
    socket.onopen = () => { if (!stopped) { opened = true; onOpen(office); } };
    socket.onmessage = ({ data }) => {
      if (stopped) return;
      let message: LiveMessage;
      try { message = JSON.parse(String(data)) as LiveMessage; } catch { return; }
      onMessage(message);
    };
    socket.onclose = () => {
      socket = null;
      if (stopped) return;
      if (opened) onLost();
      retry = setTimeout(connect, retryMs);
    };
  };
  void connect();
  return { stop: () => { stopped = true; clearTimeout(retry); socket?.close(); }, now: () => void connect() };
}
