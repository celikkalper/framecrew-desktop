/**
 * Opens the built Mac app the way Finder does (hardly any search path) with a fresh office, and waits until the office is on its window.
 * node test/macSmoke.mjs <FrameCrew Desktop.app> <office folder>; runs on GitHub, which has a Mac.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

const [bundle, office] = process.argv.slice(2).map((value) => path.resolve(value));
const program = path.join(bundle, 'Contents', 'MacOS', 'FrameCrew Desktop');
const env = { HOME: homedir(), USER: process.env.USER, TMPDIR: tmpdir(), SHELL: '/bin/zsh', PATH: '/usr/bin:/bin:/usr/sbin:/sbin' };

execFileSync('codesign', ['--verify', '--deep', '--strict', bundle], { stdio: 'inherit' });
const pty = path.join(bundle, 'Contents', 'Resources', 'app.asar', 'node_modules', 'node-pty');
const said = execFileSync(program, ['-e', `const p = require(${JSON.stringify(pty)}).spawn('/bin/echo', ['terminal works'], {}); p.onData((data) => process.stdout.write(data)); p.onExit(() => process.exit(0));`], { env: { ...env, ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8', timeout: 30_000 });
if (!said.includes('terminal works')) throw new Error(`The terminal of the chat does not start: ${said}`);
console.log('signature and terminal: OK');

const data = mkdtempSync(path.join(tmpdir(), 'framecrew-'));
writeFileSync(path.join(data, 'settings.json'), JSON.stringify({ officeFolder: office, officeFolders: [office], chatOpen: true }));
const app = spawn(program, ['--remote-debugging-port=9333', `--user-data-dir=${data}`], { env, stdio: 'inherit' });
let ended = false;
app.on('exit', () => { ended = true; });
const pages = async () => { try { return (await (await fetch('http://127.0.0.1:9333/json')).json()).map(({ url }) => url); } catch { return []; } };
const end = Date.now() + 12 * 60_000;
let seen = [];
while (!ended && Date.now() < end) {
  seen = await pages();
  if (seen.some((url) => /^http:\/\/127\.0\.0\.1:\d+\//.test(url))) break;
  await new Promise((resolve) => setTimeout(resolve, 3000));
}
const works = seen.some((url) => url.startsWith('http://127.0.0.1:')) && seen.some((url) => url.endsWith('#chat'));
await new Promise((resolve) => setTimeout(resolve, 8000));
try { execFileSync('screencapture', ['-x', 'dist/mac-smoke.png']); } catch (error) { console.log(`no picture: ${error.message}`); }
app.kill();
console.log(works ? 'office on the window: OK' : `The office did not open. Pages: ${seen.join(', ') || 'none'}`);
process.exit(works ? 0 : 1);
