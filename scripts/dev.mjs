import { spawn } from 'node:child_process';

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function launch(name, args) {
  const child = spawn(npmCmd, args, {
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
  });

  child.stdout.on('data', (chunk) => {
    process.stdout.write(`[${name}] ${chunk}`);
  });
  child.stderr.on('data', (chunk) => {
    process.stderr.write(`[${name}] ${chunk}`);
  });
  return child;
}

const serverProc = launch('server', ['--prefix', 'server', 'run', 'dev']);
const clientProc = launch('client', ['--prefix', 'client', 'run', 'dev']);

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  serverProc.kill();
  clientProc.kill();
  process.exit(code);
}

serverProc.on('exit', (code) => {
  if (!shuttingDown && code) shutdown(code);
});

clientProc.on('exit', (code) => {
  if (!shuttingDown && code) shutdown(code);
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
