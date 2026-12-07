# `setup-node-and-pnpm`

Sets up pnpm and Node.js and installs the dependencies, caching `node_modules`.

- Node.js version from `.nvmrc`:

  ```yml
  - name: Install Dependencies
    uses: marcalexiei/github-actions/setup-node-and-pnpm@202034e58f261f22076013cc79dac8aa57546b57 # v5.0.0
  ```

- Explicit Node.js version:

  ```yml
  - name: Install Dependencies
    uses: marcalexiei/github-actions/setup-node-and-pnpm@202034e58f261f22076013cc79dac8aa57546b57 # v5.0.0
    with:
      node-version: ${{ matrix.node }}
  ```

The pnpm version comes from the `packageManager` field in `package.json`: an exact version, 12 or later.
Its native binary and bundled node-gyp are downloaded from the npm registry and checked against npm's signature.

`node-version`, or `.nvmrc`, takes a major, minor or exact version (`24`, `24.11`, `24.11.1`); ranges such as `lts/*` are rejected.
Quote a minor that ends in 0 (`'24.10'`): YAML reads `24.10` as the number `24.1`.
A major or minor resolves to the latest release on nodejs.org, which `actions/setup-node`'s own list can trail by hours.
Node.js is downloaded from nodejs.org and checked against its `SHASUMS256.txt`, unless the runner image already ships that version.
If nodejs.org is unreachable, `actions/setup-node` installs Node.js instead, with a warning.
Both download while `node_modules` restores.

On an exact cache hit, `pnpm install` and its lifecycle scripts are skipped, and the `cache-hit` output is `'true'`.
For the rest of the job, pnpm then only warns, instead of installing again, when it finds `node_modules` out of sync before a `pnpm run`.
After a change to the lockfile or a `package.json` (anything but `version`), the last `node_modules` saved for the same Node.js major and pnpm version is restored, and `pnpm install` only adds what changed.

- `node_modules` is not cached on Windows runners.
- Caches are saved only on the default branch, the one branch whose caches every pull request can read.
- When parallel jobs share a lockfile, let only one save the cache:

  ```yml
  - name: Install Dependencies
    uses: marcalexiei/github-actions/setup-node-and-pnpm@202034e58f261f22076013cc79dac8aa57546b57 # v5.0.0
    with:
      save-cache: false
  ```

- Jobs with `ignore-scripts: true` share a cache of their own, which one of them has to save.

In a job that publishes or holds a write token, skip the cache and lifecycle scripts:
otherwise a cache any `main` run could save, or a dependency's `postinstall`, runs with those rights.
The action cannot see a job's permissions, so it never does this by itself: pass both inputs.

```yml
- name: Install Dependencies
  uses: marcalexiei/github-actions/setup-node-and-pnpm@202034e58f261f22076013cc79dac8aa57546b57 # v5.0.0
  with:
    cache: false
    ignore-scripts: true
```

No registry is set up by default; trusted publishing to npm needs none.
To authenticate with a token, pass `registry-url` and set `NODE_AUTH_TOKEN` on the steps that need it:

```yml
- name: Install Dependencies
  uses: marcalexiei/github-actions/setup-node-and-pnpm@202034e58f261f22076013cc79dac8aa57546b57 # v5.0.0
  with:
    registry-url: https://registry.npmjs.org

- name: Publish
  run: pnpm publish
  env:
    NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```
