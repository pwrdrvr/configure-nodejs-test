# configure-nodejs-test

Dogfood and validation harness for [`pwrdrvr/configure-nodejs`](https://github.com/pwrdrvr/configure-nodejs).

The workflow in this repository checks out `pwrdrvr/configure-nodejs` at a configurable ref, runs unit tests against its helper scripts, and exercises npm, pnpm, and Yarn fixtures through the action entrypoint.

It also covers the two Node.js version behaviors a consumer can trip over:

- **Floating specs.** `lts/*` cannot be classified from the string, so the action resolves it with `actions/setup-node` before it can build the cache key. A `lookup-only` gate on a floating spec therefore installs Node.js even on a cache hit, which the `Fixture Floating` jobs assert.
- **Major separation.** `NODE_MODULE_VERSION` changes with each Node.js major, and for npm and Yarn the action skips installation entirely on a cache hit. The `Node Major Separation` job proves a tree installed under Node 22 is never restored under Node 24, and that each major still restores its own entry.

Run the workflow with `workflow_dispatch` and a `configure-nodejs-ref` to validate a branch or tag before it is released.

The Corepack matrix checks pinned pnpm and Yarn on Linux, macOS, and Windows.
It removes local Corepack and dependency caches before lookup-only and warm
restore checks, and disables Corepack networking during activation. A second
dependency cache key verifies the Corepack cache is independent. All platforms
also run the harness and checked-out action unit tests.

Dispatch `CI` with `configure-nodejs-ref` set to a full commit SHA. Set
`require-corepack-cache-miss` to true for a fresh branch's initial cold run;
leave it false for subsequent warm runs. The initial cache probe is recorded
in either case. Corepack networking is disabled, while dependency installation
may still use its registry.

Compatibility checks additionally cover `cache-corepack: false`, an independently
prepopulated caller home (including a path containing spaces), caller overrides
after an action-owned invocation, and switching pinned manager versions while
preserving managed ownership. Caller-home activation runs with Corepack network
access disabled; dependency registry access is separate and remains allowed.

After each compatibility run, save `gh run view RUN_ID --repo
pwrdrvr/configure-nodejs-test --log` output and run
`node scripts/assert-corepack-compat-logs.mjs LOG_FILE`. This required evidence
check asserts that each compatibility invocation activated the pinned manager,
ran only dependency cache operations, and ran no Corepack cache restore/save.
The opt-out test runs first with genuinely unset home variables: an empty
`COREPACK_HOME` is an invalid path to Corepack, not its default home.
