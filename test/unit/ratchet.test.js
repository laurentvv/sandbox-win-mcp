// Count-based anti-regression ratchets (pattern from microsoft/litebox dev_tests/src/ratchet.rs):
// linters cannot easily count project-wide habits, so plain tests pin the total per scope and fail
// on growth. Going UNDER the pinned count is good news — lower the cap so the ratchet keeps biting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../../src/core.js';

const scopeFiles = (dir, re) => fs.readdirSync(path.join(ROOT, dir))
  .filter((f) => re.test(f)).map((f) => path.join(ROOT, dir, f));

// [what, files, pattern, pinned max] — max must match today's count, or the test says which way to move it.
const RATCHETS = [
  ['dynamic code evaluation (eval / new Function) in src', scopeFiles('src', /\.js$/), /\beval\(|\bnew Function\(/g, 0],
  ['console.log in src/server.js (stdio protocol must stay clean)', [path.join(ROOT, 'src', 'server.js')], /\bconsole\.log\(/g, 0],
  // Known offender: deploy.js:38 hashes via a sync PowerShell call. New sync execs need justification.
  ['blocking sync exec in src (execSync / execFileSync)', scopeFiles('src', /\.js$/), /\bexecSync\(|\bexecFileSync\(/g, 1],
  ['TODO/FIXME markers in src', scopeFiles('src', /\.js$/), /\bTODO\b|\bFIXME\b/g, 0],
];

test('ratchet config is valid: every scope matches at least one file', () => {
  for (const [what, files] of RATCHETS) assert.ok(files.length > 0, `scope matches no file: ${what}`);
});

for (const [what, files, pattern, max] of RATCHETS) {
  test(`ratchet: ${what} <= ${max}`, () => {
    const hits = files.flatMap((f) => (fs.readFileSync(f, 'utf8').match(pattern) || []).map((m) => `${path.relative(ROOT, f)}: ${m}`));
    if (hits.length < max) assert.fail(`${what}: count dropped to ${hits.length} — lower the pinned cap to ${hits.length}`);
    if (hits.length > max) assert.fail(`${what}: grew to ${hits.length} (cap ${max}).\n  ${hits.join('\n  ')}`);
  });
}
