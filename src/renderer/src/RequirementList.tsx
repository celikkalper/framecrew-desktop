import type { Requirements } from '../../shared/appState';
import type { strings } from '../../shared/strings';
import { Button } from '@/components/ui/button';

/** Node.js and Git: what is there, and where to get what is not. */
export function RequirementList({ requirements, s }: { requirements: Requirements | null; s: (typeof strings)['tr'] }) {
  if (!requirements) return <p className="mt-4 text-xs text-muted-foreground">{s.checking}</p>;
  const { node, git } = requirements;
  const rows = [
    { name: 'Node.js', ...node, needed: s.nodeNeeded, get: 'getNode' as const },
    { name: 'Git', ...git, needed: s.gitNeeded, get: 'getGit' as const },
  ];
  return (
    <div className="mt-4">
      <ul className="divide-y rounded-md border text-[13px]">
        {rows.map(({ name, ok, version, needed, get }) => (
          <li key={name} className="flex min-h-11 items-center justify-between gap-3 px-3 py-1.5">
            <span><span className="font-medium">{ok ? name : needed}</span> <span className={ok ? 'text-pass' : 'text-primary'}>{ok ? s.found(version!) : version ? s.oldVersion(version) : s.notFound}</span></span>
            {!ok && <Button size="xs" onClick={() => void window.desktop.act(get)}>{s.download}</Button>}
          </li>
        ))}
      </ul>
      {!(node.ok && git.ok) && <Button className="mt-2" size="xs" onClick={() => void window.desktop.act('checkRequirements')}>{s.checkAgain}</Button>}
    </div>
  );
}
