# configure-nodejs-test

Dogfood and validation harness for [`pwrdrvr/configure-nodejs`](https://github.com/pwrdrvr/configure-nodejs).

The workflow in this repository checks out `pwrdrvr/configure-nodejs` at a configurable ref, runs unit tests against its helper scripts, and exercises npm, pnpm, and Yarn fixtures through the action entrypoint.

It also covers the two Node.js version behaviors a consumer can trip over:

- **Floating specs.** `lts/*` cannot be classified from the string, so the action resolves it with `actions/setup-node` before it can build the cache key. A `lookup-only` gate on a floating spec therefore installs Node.js even on a cache hit, which the `Fixture Floating` jobs assert.
- **Major separation.** `NODE_MODULE_VERSION` changes with each Node.js major, and for npm and Yarn the action skips installation entirely on a cache hit. The `Node Major Separation` job proves a tree installed under Node 22 is never restored under Node 24, and that each major still restores its own entry.

Run the workflow with `workflow_dispatch` and a `configure-nodejs-ref` to validate a branch or tag before it is released.
