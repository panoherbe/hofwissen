// Jede Datei der Oberfläche und des Servers lässt sich laden (ein Tippfehler in der Redaktion fiel sonst erst im Browser auf).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

for (const dir of ['src/web', 'src/server', 'src/shared', 'test/e2e']) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    test(`${dir}/${f} ist gültiges JavaScript`, () => {
      assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', `${dir}/${f}`], { stdio: 'pipe' }));
    });
  }
}
