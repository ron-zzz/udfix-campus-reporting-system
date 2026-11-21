// Starts the NLP service (app.py) for `npm run dev` / `npm run nlp`. Uses the project's
// virtual environment at ml-service/.venv when it exists, so it doesn't need to be
// activated first. Otherwise falls back to the Python on PATH, which then needs the
// packages in ml-service/requirements.txt.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const serviceDir = dirname(fileURLToPath(import.meta.url));
const isWindows = process.platform === 'win32';
const venvPython = isWindows
  ? join(serviceDir, '.venv', 'Scripts', 'python.exe')
  : join(serviceDir, '.venv', 'bin', 'python');

let python = venvPython;
if (!existsSync(venvPython)) {
  python = isWindows ? 'python' : 'python3';
  console.warn(
    `No virtual environment at ${join(serviceDir, '.venv')}; using "${python}" from PATH. ` +
    'See "Using the traditional NLP model" in README.md to create it.'
  );
}

const child = spawn(python, [join(serviceDir, 'app.py')], { stdio: 'inherit' });

child.on('error', (error) => {
  console.error(`Could not start the NLP service with "${python}": ${error.message}`);
  process.exit(1);
});
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));

// Pass stop signals on to Python so it doesn't keep port 8000 open after this exits.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}
