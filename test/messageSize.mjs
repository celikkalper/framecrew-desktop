// node test/messageSize.mjs after "npm run build": measures the app's message windows on this computer.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { rolldown } from 'rolldown';

const file = 'out/main/messageSize.js';
const bundle = await rolldown({ input: 'test/messageSize.ts', external: ['electron'], platform: 'node' });
await bundle.write({ file, format: 'esm' });
const { status } = spawnSync(createRequire(import.meta.url)('electron'), [file], { stdio: 'inherit', timeout: 90_000 });
process.exit(status ?? 1);
