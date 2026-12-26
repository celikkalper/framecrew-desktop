import { spawn } from 'node:child_process';

export interface CommandResult { code: number | 'missing'; output: string }
interface Options { cwd?: string; env?: NodeJS.ProcessEnv; onLine?: (line: string) => void }

export const lastLines = (text: string, count: number) => text.trimEnd().split(/\r?\n/).slice(-count).join('\n');
const plain = (text: string) => text.replace(/\u001b\[[0-9;?]*[A-Za-z]/g, '');

/** Runs a program without a window. The program and its arguments are always fixed ones of this app, or a folder the user picked. */
export function runCommand(program: string, args: string[], options: Options = {}): Promise<CommandResult> {
  return follow(spawn(program, args, { cwd: options.cwd, env: options.env ?? process.env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }), options);
}

/** npm is a script on Windows and needs a shell, so only these fixed commands can be run. */
export function runNpm(command: 'npm run update', options: Options = {}): Promise<CommandResult> {
  return follow(spawn(command, { cwd: options.cwd, env: options.env ?? process.env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, shell: true }), options);
}

function follow(child: ReturnType<typeof spawn>, { onLine }: Options): Promise<CommandResult> {
  return new Promise((resolve) => {
    let output = '';
    const read = (chunk: string) => {
      // Progress lines of git overwrite each other with a bare carriage return.
      output = (output + plain(chunk).replace(/\r(?!\n)/g, '\n')).slice(-60_000);
      const line = lastLines(output, 1).trim();
      if (line) onLine?.(line);
    };
    for (const stream of [child.stdout, child.stderr]) { stream?.setEncoding('utf8'); stream?.on('data', read); }
    child.on('error', (error: NodeJS.ErrnoException) => resolve({ code: error.code === 'ENOENT' ? 'missing' : 1, output: output + error.message }));
    // Not 'close': an office started by the command may keep the pipe open.
    child.on('exit', (code) => setTimeout(() => resolve({ code: code ?? 1, output }), 50));
  });
}
