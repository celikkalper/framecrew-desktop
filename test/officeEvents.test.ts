import { describe, expect, it } from 'vitest';
import { ApprovalWatcher, ongoingWork, type LiveMessage, type OfficeEvent, type Snapshot } from '../src/main/officeEvents';

const started = (title: string): OfficeEvent => ({ type: 'job.started', title });
const asked = (id: string): OfficeEvent => ({ type: 'approval.requested', approval: { id, title: `Card ${id}` } });
const decided = (approvalId: string): OfficeEvent => ({ type: 'approval.decided', approvalId });
const snapshot = (jobs: Snapshot['jobs'] = [], lobby: OfficeEvent[] = []): Snapshot => ({ type: 'snapshot', jobs, lobby });
const event = (jobId: string, value: OfficeEvent): LiveMessage => ({ type: 'event', jobId, event: value });
const job = (id: string, channel: string | null, events: OfficeEvent[], connected = false) => ({ id, channel, connected, events });

describe('waiting approvals', () => {
  it('announces a new card with the title of its job', () => {
    const watcher = new ApprovalWatcher();
    watcher.apply(snapshot());
    watcher.apply({ type: 'job', job: { id: 'a', channel: null } });
    watcher.apply(event('a', started('Bread')));
    expect(watcher.apply(event('a', asked('1')))).toEqual({ added: [{ id: '1', jobId: 'a', title: 'Card 1', jobTitle: 'Bread' }], removed: [] });
    expect(watcher.count).toBe(1);
  });

  it('counts cards that already waited without announcing them, but announces what came during a lost connection', () => {
    const watcher = new ApprovalWatcher();
    expect(watcher.apply(snapshot([job('a', 'bread', [started('A'), asked('1')])])).added).toEqual([]);
    expect(watcher.count).toBe(1);
    const again = watcher.apply(snapshot([job('a', 'bread', [started('A'), asked('1'), decided('1'), asked('2')])]));
    expect([again.added.map(({ id }) => id), again.removed]).toEqual([['2'], ['1']]);
  });

  it('knows which chat works on which channel, the newest job last', () => {
    const watcher = new ApprovalWatcher();
    watcher.apply(snapshot([{ ...job('a', 'margin', [started('A')]), clientId: 'c1', channelName: 'Margin' }, job('old', 'bread', [])]));
    watcher.apply({ type: 'job', job: { id: 'b', channel: null, clientId: 'c1' } });
    expect(watcher.works).toEqual([{ job: 'a', client: 'c1', channel: 'Margin' }]);
    watcher.apply({ type: 'job', job: { id: 'b', channel: 'nutmeg-and-nest', clientId: 'c1' } });
    expect(watcher.works.at(-1)).toEqual({ job: 'b', client: 'c1', channel: 'nutmeg-and-nest' });
    watcher.apply({ type: 'closed', jobId: 'b' });
    expect(watcher.works.map(({ job: id }) => id)).toEqual(['a']);
  });

  it('knows the chats that have the office tools', () => {
    const watcher = new ApprovalWatcher();
    watcher.apply(snapshot());
    expect(watcher.clients).toEqual([]);
    watcher.apply({ type: 'clients', clients: [{ id: 'c1', platform: 'antigravity' }] });
    watcher.apply(event('a', asked('1')));
    expect(watcher.clients.map(({ id }) => id)).toEqual(['c1']);
  });

  it('forgets a card that was decided, closed, or whose job left the screen', () => {
    const watcher = new ApprovalWatcher();
    watcher.apply(snapshot([job('a', 'bread', [asked('1'), asked('2'), asked('3')])]));
    expect(watcher.apply(event('a', decided('1'))).removed).toEqual(['1']);
    expect(watcher.apply(event('a', { type: 'approval.closed', approvalId: '2' })).removed).toEqual(['2']);
    expect(watcher.apply({ type: 'closed', jobId: 'a' }).removed).toEqual(['3']);
    expect(watcher.count).toBe(0);
  });

  it('points to the channel the job has now, and to the general tab without one', () => {
    const watcher = new ApprovalWatcher();
    watcher.apply(snapshot([job('a', null, [])]));
    expect(watcher.addressOf('a')).toBe('channel=-&job=a');
    watcher.apply({ type: 'job', job: { id: 'a', channel: 'my bread' } });
    expect(watcher.addressOf('a')).toBe('channel=my+bread&job=a');
    expect(watcher.addressOf('lobby')).toBe('channel=-');
  });
});

describe('work in progress', () => {
  const render = (phase: string): OfficeEvent => ({ type: 'render.progress', phase, video: 'bread' });
  it('is a connected chat, a working agent or a render', () => {
    expect(ongoingWork(snapshot([
      job('connected', null, [started('Chat')], true),
      job('agent', null, [started('Agent'), { type: 'agent.started', agentId: 'editor' }]),
      job('render', null, [started('Render'), { type: 'job.finished' }, render('frames')]),
      job('left', null, [started('Left behind'), { type: 'agent.started', agentId: 'editor' }, { type: 'agent.finished', agentId: 'editor' }, render('done')]),
      job('finished', null, [started('Finished'), { type: 'job.finished' }], true),
    ]))).toEqual(['Chat', 'Agent', 'Render']);
  });
  it('is also a render that belongs to no job', () => {
    expect(ongoingWork(snapshot([], [render('frames')]))).toEqual(['Render: bread']);
    expect(ongoingWork(snapshot([], [render('stopped')]))).toEqual([]);
  });
});

it('knows which chat waits for an approval', () => {
  const watcher = new ApprovalWatcher();
  const job = (id: string, clientId: string | null) => ({ id, channel: null, clientId, events: [] });
  watcher.apply({ type: 'snapshot', jobs: [job('j1', 'a'), job('j2', 'b')], lobby: [] });
  watcher.apply({ type: 'event', jobId: 'j1', event: { type: 'approval.requested', approval: { id: 'x', title: 'Draft' } } as OfficeEvent });
  expect([watcher.waitsFor('a'), watcher.waitsFor('b'), watcher.waitsFor(null)]).toEqual([true, false, false]);
  watcher.apply({ type: 'event', jobId: 'j1', event: { type: 'approval.decided', approvalId: 'x' } as OfficeEvent });
  expect(watcher.waitsFor('a')).toBe(false);
});
