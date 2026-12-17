# marcalexiei Github Actions

Shared Github Actions utilities across marcalexiei account

> [!NOTE]
> For security, pin actions to a full commit SHA rather than a mutable ref like `@main`.
> Each action's README examples are re-pinned to the latest release's SHA, which the [release page](https://github.com/marcalexiei/github-actions/releases) also lists.

## Actions

- [`setup-node-and-pnpm`](setup-node-and-pnpm/README.md): sets up pnpm and Node.js, and installs the dependencies with `node_modules` cached
- [`pin-readme-version`](pin-readme-version/README.md): points the `uses:` lines in a README at the commit a release tag was cut from
- [`check-needs`](check-needs/README.md): a gate job that fails unless every needed job succeeded, counting each matrix leg on its own
- [`audit-github-actions`](audit-github-actions/README.md): runs zizmor and jactionlint, on a pull request only when the workflows changed
- [`tag-approved-changeset-releases`](tag-approved-changeset-releases/README.md): tags each version approved on npm at the commit its provenance names, and creates its GitHub release
