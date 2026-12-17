# `changeset-tag-approved-releases`

For a monorepo released with Changesets and [staged publishing](https://docs.npmjs.com/staged-publishing): run it after approving the staged versions on npm.
It tags each approved version `<name>@<version>` at the commit its npm provenance names, and creates its GitHub release from that commit's `CHANGELOG.md`.

```yml
on:
  workflow_dispatch:

jobs:
  tag:
    name: Tag
    runs-on: ubuntu-26.04
    timeout-minutes: 5
    permissions:
      contents: write # pushes the tags and releases
    outputs:
      published: ${{ steps.tag.outputs.published }}
      published-packages: ${{ steps.tag.outputs.published-packages }}
    steps:
      - name: Checkout
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
          fetch-depth: 0 # the tags, and the changelogs at the published commit

      - name: Tag the approved versions
        id: tag
        uses: marcalexiei/github-actions/changeset-tag-approved-releases@202034e58f261f22076013cc79dac8aa57546b57 # v5.0.0
        with:
          token: ${{ github.token }}
```

Why not `changeset git-tag` and changesets/action?
That pair tags every untagged version, staged or not, and changesets/action pushes each tag at the commit the workflow runs on.
Once anything merges after the release, that is the wrong commit.

- A package is any tracked `package.json` that is not `private` and has a `name` and a `version`, workspace or not; one with a tag already is skipped.
  A tracked fixture or example that fits blocks every run, so mark it `private`.
- It tags nothing, and fails, while a version is still staged or was rejected.
  It fails too when a version's provenance names no commit, a build in another repository, a commit that is not an ancestor of the checkout or holds another version, or one whose `CHANGELOG.md` has no entry for it.
  A version published before you adopted it, untagged and without provenance, therefore needs its tag by hand first.
- The provenance is read from the registry without checking its signature, which is why its commit is held to all of the above.
- A release that cannot be created does not stop the others: the outputs name the ones created, and the step fails.
  Run it again to retry; a job reading the outputs should run with `if: ${{ !cancelled() && needs.tag.outputs.published == 'true' }}`.
- A version with `-` in it is released as a prerelease.
- `dry-run: true` lists what it would tag and creates nothing; any value other than `true` or `false` fails.
- `published-packages` has changesets/action's shape, so a job commenting on the shipped PRs reads it unchanged.
- It needs `git`, `jq`, `curl` and `gh`, which GitHub's Ubuntu runners ship.
