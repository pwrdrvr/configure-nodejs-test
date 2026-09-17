// Audit completed `gh run view --log` output. Environment assertions alone
// cannot prove a cache save/restore step was skipped, so inspect executed steps.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const log = fs.readFileSync(process.argv[2], 'utf8');
const phases = [
  'Compatibility opt-out activation',
  'Compatibility caller home offline activation',
  'Compatibility caller override after managed activation',
];
for (const os of ['ubuntu-latest', 'macos-latest', 'windows-latest']) {
  for (const manager of ['pnpm', 'yarn']) {
    const job = `Corepack cache (${os}, ${manager})`;
    for (const phase of phases) {
      const lines = log.split('\n').filter(line => line.startsWith(`${job}\t${phase}\t`));
      assert.ok(lines.length, `Missing log evidence: ${job} / ${phase}`);
      const text = lines.join('\n');
      const restores = text.match(/##\[group\]Run actions\/cache\/restore@v5/g) ?? [];
      const saves = text.match(/##\[group\]Run actions\/cache\/save@v5/g) ?? [];
      assert.equal(restores.length, 1, `${job} / ${phase}: only dependency restore may run`);
      assert.equal(saves.length, phase === phases[0] ? 1 : 0, `${job} / ${phase}: only the cold opt-out dependency cache may be saved`);
      assert.doesNotMatch(text, /key: corepack-v1-/);
      assert.match(text, /\[command\].*corepack(?:\.cmd)? prepare/);
      assert.match(text, new RegExp(`Preparing ${manager}@`));
      console.log(`PASS ${job} / ${phase}: activation ran; Corepack restore/save absent`);
    }
  }
}
