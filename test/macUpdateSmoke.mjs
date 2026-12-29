/**
 * Lets an older build of the real app update itself to the newest published version, once with the Update button and once by quitting.
 * node test/macUpdateSmoke.mjs <FrameCrew Desktop.app of an older version> <older version>; runs on GitHub, which has a Mac.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

const built = path.resolve(process.argv[2]);
const old = process.argv[3];
const place = '/Applications/FrameCrew Desktop.app';
const env = { HOME: homedir(), USER: process.env.USER, TMPDIR: tmpdir(), SHELL: '/bin/zsh', PATH: '/usr/bin:/bin:/usr/sbin:/sbin' };
/** Written at once, and once more as a note on the run: the end of the log can be missing. */
const done = [];
const log = (line) => writeSync(1, `${line}\n`);
let way = '';
const ok = (what) => { done.push(`${way}: ${what}`); log(`${what}: OK`); };
// Only the last line of this file makes the trial a success.
process.exitCode = 1;
process.on('exit', (code) => log(`::notice title=Mac update, code ${code}::${done.join('%0A')}`));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (what, seconds, look) => {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(500)) { const found = await look(); if (found) { ok(what); return found; } }
  throw new Error(`Not reached: ${what}`);
};
const versionAt = () => { try { return execFileSync('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', '-o', '-', `${place}/Contents/Info.plist`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
const running = () => { try { return execFileSync('pgrep', ['-f', `^${place}/Contents/MacOS/FrameCrew Desktop`], { encoding: 'utf8' }).trim().split('\n').map(Number); } catch { return []; } };

/** Runs a line in the app's main process or in one of its pages. */
async function evaluate(address, expression) {
  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  const answer = await new Promise((resolve) => { socket.onmessage = ({ data }) => { const got = JSON.parse(data); if (got.id === 1) resolve(got); }; socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
  socket.close();
  if (answer.result?.exceptionDetails) throw new Error(JSON.stringify(answer.result.exceptionDetails));
  return answer.result?.result?.value;
}
const targets = async (port) => { try { return await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { return []; } };

for (way of ['button', 'quit']) {
  log(`--- ${way}`);
  rmSync(place, { recursive: true, force: true });
  execFileSync('ditto', [built, place]);
  if (versionAt() !== old) throw new Error(`The old app is ${versionAt()}`);
  const data = mkdtempSync(path.join(tmpdir(), 'framecrew-'));
  const app = spawn(`${place}/Contents/MacOS/FrameCrew Desktop`, ['--inspect=9444', '--remote-debugging-port=9333', `--user-data-dir=${data}`], { env, stdio: 'inherit' });
  const main = await until('the old app runs', 60, async () => (await targets(9444))[0]?.webSocketDebuggerUrl);
  const page = await until('its page', 60, async () => (await targets(9333)).find(({ type, url }) => type === 'page' && url.startsWith('file:'))?.webSocketDebuggerUrl);
  // The questions of the app are windows of the Mac itself; here they are answered with a button by its number, at first the second: not now.
  // GitHub lets the many users of its machines ask only so often without a name, so the app's question about versions carries the run's own.
  const electron = "process.getBuiltinModule('module').createRequire(process.execPath)('electron')";
  await evaluate(main, `(() => {
    globalThis.answer = 1;
    ${electron}.dialog.showMessageBox = async (...given) => { console.log('asked: ' + given.at(-1).message); return { response: globalThis.answer, checkboxChecked: false }; };
    const ask = globalThis.fetch;
    globalThis.fetch = (url, how = {}) => ask(url, String(url).startsWith('https://api.github.com/') ? { ...how, headers: { ...how.headers, authorization: ${JSON.stringify(`Bearer ${process.env.GH_TOKEN}`)} } } : how);
    return true;
  })()`);
  let told = '';
  let again = false;
  const update = await until('the new version is downloaded and checked', 300, async () => {
    const state = await evaluate(page, 'window.desktop.getState().then(({ appUpdate }) => appUpdate)');
    if (JSON.stringify(state) !== told && state.status !== 'downloading') log(told = JSON.stringify(state));
    if (state.status === 'failed' && !state.version && !again) {
      again = true;
      const { status, headers } = await fetch('https://api.github.com/repos/celikkalper/framecrew-desktop/releases?per_page=1');
      log(`GitHub without a name: ${status}, ${headers.get('x-ratelimit-remaining')} questions left`);
      await evaluate(page, "window.desktop.act('update')");
      return false;
    }
    if (state.status === 'failed' || state.status === 'available') throw new Error(`The update stopped: ${JSON.stringify(state)}`);
    return state.status === 'ready' && state;
  });
  await evaluate(main, 'globalThis.answer = 0');
  if (way === 'button') void evaluate(page, "window.desktop.act('update')").catch(() => {});
  else void evaluate(main, `(${electron}.app.quit(), true)`).catch(() => {});
  await until('the old app has ended', 60, () => app.exitCode !== null || app.signalCode !== null);
  await until(`version ${update.version} is in its place`, 60, () => versionAt() === update.version);
  await until('nothing is left of the old one', 30, () => { const left = readdirSync(path.join(data, 'update')); return !left.length || (log(`still there: ${left}`), false); });
  execFileSync('codesign', ['--verify', '--deep', '--strict', place], { stdio: 'inherit' });
  log(`marks of the file: ${execFileSync('xattr', [place], { encoding: 'utf8' }).trim().replaceAll('\n', ', ') || 'none'}`);
  if (way === 'button') {
    const [pid] = await until('the new app has opened by itself', 60, () => { const pids = running(); return pids.length ? pids : null; });
    await wait(10_000);
    if (!running().includes(pid)) throw new Error('The new app did not stay open');
    ok(`and stays open as ${versionAt()}`);
    try { execFileSync('screencapture', ['-x', 'dist/mac-update.png']); } catch (error) { log(`no picture: ${error.message}`); }
    process.kill(pid);
    await until('it ends', 30, () => !running().length);
  } else { await wait(5000); if (running().length) throw new Error('The app opened again after it was quit'); ok('stays closed'); }
}
process.exit(0);
