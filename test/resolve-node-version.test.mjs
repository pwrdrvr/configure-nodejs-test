import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildResult,
  parseNodeVersionSpec,
  shouldInstallDependencies,
} from '../configure-nodejs/scripts/resolve-node-version.mjs';

// Dogfood coverage for the Node.js version classifier. The upstream repository
// owns the exhaustive table; this file pins the behavior a consumer depends on,
// against whatever ref of configure-nodejs is being validated.

test('a spec that cannot cross a major is keyed without resolving Node.js', () => {
  for (const spec of ['22.x', '24.14.1', '24', '~22.3.0', '^24.1.0']) {
    const parsed = parseNodeVersionSpec(spec);

    assert.equal(
      parsed.isFloating,
      false,
      `"${spec}" must keep the restore-before-setup-node fast path`,
    );
    assert.equal(buildResult({ nodeVersion: spec }).resolvedFrom, 'spec');
  }
});

test('a spec that can cross a major refuses to be keyed from the string', () => {
  for (const spec of ['lts/*', 'latest', 'node', '>=20', '*']) {
    assert.equal(
      parseNodeVersionSpec(spec).isFloating,
      true,
      `"${spec}" can move between majors and must be resolved first`,
    );
    assert.throws(
      () => buildResult({ nodeVersion: spec }),
      /must use the version actions\/setup-node installed/,
    );
  }
});

test('the cache key separates Node.js majors and only majors', () => {
  const key = (nodeVersion, installedNodeVersion) =>
    buildResult({ nodeVersion, installedNodeVersion }).nodeCacheKeySegment;

  // The regression: `lts/*` used to contribute a constant string to the key,
  // so a runner image moving from Node 22 to Node 24 restored a node_modules
  // whose native addons were built against the previous NODE_MODULE_VERSION.
  assert.notEqual(key('lts/*', '22.20.0'), key('lts/*', '24.18.0'));

  // ABI is stable within a major, so pinning differently inside one major must
  // not fragment the cache.
  assert.equal(key('24.14.1'), key('24.18.0'));
  assert.equal(key('24.x'), key('^24.1.0'));
  assert.equal(key('lts/*', '24.14.1'), key('lts/*', '24.18.0'));
});

test('a cache hit still installs for pnpm, and never for a lookup-only gate', () => {
  const install = (packageManager, lookupOnly) =>
    shouldInstallDependencies({
      packageManager,
      cacheHit: true,
      lookupOnly,
      mismatch: null,
    });

  assert.equal(install('npm', false), false);
  assert.equal(install('yarn', false), false);
  assert.equal(install('pnpm', false), true);
  assert.equal(install('pnpm', true), false);
});
