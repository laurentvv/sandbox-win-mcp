// Golden snapshot of `sbx help` (pattern from microsoft/litebox snapshot_tests.rs): normalize the
// volatile parts (version, machine-local HOME) before comparing, so the committed snapshot stays
// readable and the diff on failure points at the exact line. Regenerate with:
//   UPDATE_SNAPSHOTS=1 node --test test/unit/cli-help.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, VERSION, HOME } from '../../src/core.js';

const SNAP = path.join(ROOT, 'test', 'snapshots', 'help.txt');

// Spawning the real CLI (not importing it) exercises the full path — cli.js runs main at import.
const normalize = (s) => s
  .replaceAll(`sbx ${VERSION}`, 'sbx <VERSION>')
  .replaceAll(HOME, '<HOME>')
  .replaceAll(process.env.LOCALAPPDATA || '', '<LOCALAPPDATA>')
  .replace(/\r\n/g, '\n');

test('sbx help golden snapshot', () => {
  const actual = normalize(execFileSync(process.execPath, [path.join(ROOT, 'src', 'cli.js'), 'help'], { encoding: 'utf8' }));
  if (process.env.UPDATE_SNAPSHOTS) {
    fs.mkdirSync(path.dirname(SNAP), { recursive: true });
    fs.writeFileSync(SNAP, actual);
    console.log(`snapshot updated: ${path.relative(ROOT, SNAP)}`);
    return;
  }
  let expected = null;
  try { expected = fs.readFileSync(SNAP, 'utf8').replace(/\r\n/g, '\n'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (expected === null) assert.fail(`missing snapshot ${SNAP} — run UPDATE_SNAPSHOTS=1 node --test test/unit/cli-help.test.js`);
  if (actual !== expected) {
    const a = actual.split('\n'); const e = expected.split('\n');
    const at = e.findIndex((line, i) => line !== a[i]);
    assert.fail(`help text diverged at snapshot line ${at + 1} (${SNAP}):\n` +
      `  expected: ${JSON.stringify(e[at])}\n  actual:   ${JSON.stringify(a[at])}\n` +
      `  intended change? regenerate with UPDATE_SNAPSHOTS=1`);
  }
});
