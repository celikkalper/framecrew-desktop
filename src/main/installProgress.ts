import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { InstallProgress, InstallStep } from '../shared/appState';

/** The steps in their order, each with its share of the bar (about the size of what it brings). */
const shares: [InstallStep, number][] = [['download', 5], ['web', 32], ['server', 5], ['render', 24], ['styles', 28], ['open', 6]];

/** The bar when `step` is done to `part` (0 to 1). */
export function progressAt(step: InstallStep, part: number): InstallProgress {
  const before = shares.slice(0, shares.findIndex(([name]) => name === step)).reduce((sum, [, share]) => sum + share, 0);
  const share = shares.find(([name]) => name === step)![1];
  return { step, percent: Math.floor(before + share * Math.min(1, Math.max(0, part))) };
}

/** Git reports two parts of a download one after the other: receiving, which takes the time, and resolving. */
export function downloadProgress(line: string): InstallProgress | null {
  const [, part, percent] = /(Receiving objects|Resolving deltas):\s+(\d+)%/.exec(line) ?? [];
  if (!part) return null;
  return progressAt('download', part === 'Receiving objects' ? Number(percent) / 100 * 0.9 : 0.9 + Number(percent) / 1000);
}

interface Locked { os?: string[]; cpu?: string[]; optional?: boolean; link?: boolean }
const fits = (allowed: string[] | undefined, own: string) => !allowed || (allowed.includes(own) || (allowed.every((name) => name.startsWith('!')) && !allowed.includes(`!${own}`)));

/** npm says nothing until it is done, so its packages are counted as they arrive in the folder. */
function packagesIn(root: string): () => number {
  let places: string[] | null = null;
  return () => {
    // npm writes this list last.
    if (existsSync(path.join(root, 'node_modules', '.package-lock.json'))) return 1;
    try {
      places ??= Object.entries((JSON.parse(readFileSync(path.join(root, 'package-lock.json'), 'utf8')) as { packages: Record<string, Locked> }).packages)
        .filter(([place, { os, cpu, link }]) => place && !link && fits(os, process.platform) && fits(cpu, process.arch)).map(([place]) => path.join(root, place, 'package.json'));
    } catch { return 0; }
    // After the last package has its folder, npm is still busy with the large ones.
    return places.length ? 0.6 * places.filter((file) => existsSync(file)).length / places.length : 0;
  };
}

/** While nothing new can be seen the bar goes on ever more slowly, and never to the end of the step. */
const onward = (part: number, waited: number) => (part < 0.95 ? part + (0.95 - part) * (1 - Math.exp(-waited / 40_000)) : part);

/** Looks how far the first start of an office in this folder is: its own command installs these parts one after the other. */
export function packageProgress(folder: string, clock = Date.now): () => InstallProgress {
  const apps = (['web', 'server', 'render'] as const).map((step) => ({ step, done: packagesIn(path.join(folder, 'apps', step)) }));
  const engine = path.join(folder, 'apps', 'render', 'packs', 'explainer-video');
  const enginePackages = packagesIn(engine);
  const ports = path.join(folder, 'workspace', '.office', 'ports.json');
  const openedBefore = existsSync(ports);
  let furthest = progressAt('web', 0);
  let last: { step: InstallStep; part: number; since: number } = { step: 'web', part: 0, since: clock() };
  return () => {
    let step: InstallStep = 'styles';
    let part = existsSync(path.join(engine, 'package.json')) ? 0.4 + 0.6 * enginePackages() : existsSync(engine) ? 0.1 : 0;
    for (const app of apps) {
      const done = app.done();
      if (done < 1) { step = app.step; part = done; break; }
    }
    // Written when everything is installed and the office itself starts, also when the styles could not be downloaded.
    if (!openedBefore && existsSync(ports)) { step = 'open'; part = 0.3; }
    if (step !== last.step || part !== last.part) last = { step, part, since: clock() };
    const now = progressAt(step, onward(part, clock() - last.since));
    if (now.percent >= furthest.percent) furthest = now;
    return furthest;
  };
}
