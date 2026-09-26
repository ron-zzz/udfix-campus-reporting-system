import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  'js/router.js',
  'js/state.js',
  'js/pages.js',
  'js/components.js',
  'js/data.js',
  'js/charts.js',
  'js/aiClient.js',
];

for (const file of files) {
  const result = spawnSync('node', ['--check', path.join(root, file)], { stdio: 'inherit' });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log('Build validation passed for UD-Fix JavaScript modules.');
