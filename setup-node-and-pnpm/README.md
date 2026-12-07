# `setup-node-and-pnpm`

Usage example:

- Reading node version from `.nvmrc`

  ```yml
  - name: Install Dependencies
    uses: marcalexiei/github-actions/setup-node-and-pnpm@ca12eedd13dfae68453cddabb907892cc76994a7 # v4.2.2
  ```

- With Explicit Node.js version

  ```yml
  - name: Install Dependencies
    uses: marcalexiei/github-actions/setup-node-and-pnpm@ca12eedd13dfae68453cddabb907892cc76994a7 # v4.2.2
    with:
      node-version: ${{ matrix.node }}
  ```

pnpm version should be set in the `packageManager` field inside `package.json`.

pnpm 12 or later, as an exact version, is required. Its native binary and bundled node-gyp are downloaded from the npm registry and checked against npm's signature.

Node.js is downloaded from nodejs.org and checked against its `SHASUMS256.txt`, unless the runner image already ships that version.
`node-version`, or `.nvmrc`, is a major, minor or exact version (`24`, `24.11`, `24.11.1`); ranges such as `lts/*` are rejected.
Quote a minor that ends in 0 (`'24.10'`): YAML reads `24.10` as the number `24.1`.
A major or minor resolves to the latest release nodejs.org lists, which `actions/setup-node`'s own list can trail by hours.
When nodejs.org cannot be reached, `actions/setup-node` installs Node.js instead, with a warning.
Both download while `node_modules` restores.

`node_modules` is cached.
When `node_modules` is restored, `pnpm install` is skipped (and so are the install lifecycle scripts) and the `cache-hit` output is `'true'`.
For the rest of the job, pnpm then only warns when it finds `node_modules` out of sync before a `pnpm run`, where it would otherwise install again.
After a change to the lockfile or to a `package.json` (anything but its `version`), the last `node_modules` saved for the same Node.js major and pnpm version is restored instead, and `pnpm install` only adds what changed.

- `node_modules` is not cached on Windows runners.
- Caches are saved only on the default branch, the one place every pull request can read them from.
- When parallel jobs share a lockfile, let one of them save the caches:

  ```yml
  - name: Install Dependencies
    uses: marcalexiei/github-actions/setup-node-and-pnpm@ca12eedd13dfae68453cddabb907892cc76994a7 # v4.2.2
    with:
      save-cache: false
  ```

- Jobs with `ignore-scripts: true` share a cache of their own, so when they cache, one of them has to save it.

In a job that publishes or holds a write token, install from the registry alone, without lifecycle scripts:
a cache any `main` run could save, or a dependency's `postinstall`, would otherwise run with those rights.
The action cannot see a job's permissions, so it never does this by itself: pass both inputs.

```yml
- name: Install Dependencies
  uses: marcalexiei/github-actions/setup-node-and-pnpm@ca12eedd13dfae68453cddabb907892cc76994a7 # v4.2.2
  with:
    cache: false
    ignore-scripts: true
```

No registry is set up by default, which is enough for trusted publishing to npm.
To authenticate with a token, pass `registry-url` and set `NODE_AUTH_TOKEN` on the steps that need it:

```yml
- name: Install Dependencies
  uses: marcalexiei/github-actions/setup-node-and-pnpm@ca12eedd13dfae68453cddabb907892cc76994a7 # v4.2.2
  with:
    registry-url: https://registry.npmjs.org

- name: Publish
  run: pnpm publish
  env:
    NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```
