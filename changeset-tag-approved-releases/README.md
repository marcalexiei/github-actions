# `changeset-tag-approved-releases`

For a Changesets repository that uses npm [staged publishing](https://docs.npmjs.com/staged-publishing).
Run it after you approve the staged versions on npm.
For each approved version, it creates a tag and a GitHub release:
`v<version>` if the repository has one public package, `<name>@<version>` if it has more.
The tag goes on the commit that npm says the package was built from.

```yml
on:
  workflow_dispatch:

jobs:
  tag:
    name: Tag
    runs-on: ubuntu-26.04
    timeout-minutes: 5
    permissions:
      contents: write # creates the tags and releases
    outputs:
      published: ${{ steps.tag.outputs.published }}
      published-packages: ${{ steps.tag.outputs.published-packages }}
    steps:
      - name: Checkout
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
          fetch-depth: 0 # needs the tags and the full history

      - name: Tag the approved versions
        id: tag
        uses: marcalexiei/github-actions/changeset-tag-approved-releases@2da50632093fbf456315687e846b3525fd7c355e # v5.3.0
        with:
          token: ${{ github.token }}
```

Why not `changeset git-tag`?
It also tags versions that are not approved yet.
And changesets/action puts the tag on the current commit, which is wrong if something was merged after the release.

- It reads every tracked `package.json` that is not `private`. A test fixture with a name and a version must be `private`.
- It creates nothing and fails when a version:
  - is not approved yet;
  - has no npm provenance, like a version published before you started using it: tag it by hand;
  - was built in another repository, from a commit that is not on this branch, or from one where `package.json` has another version;
  - has no entry in `CHANGELOG.md`.
- If one release fails, it still creates the others, then fails. Run it again to retry.
  A job that reads the outputs should use `if: ${{ !cancelled() && needs.tag.outputs.published == 'true' }}`.
- `dry-run: true` only prints what it would do.
- `published-packages` has the same format as in changesets/action.
- It needs `git`, `jq`, `curl` and `gh`. GitHub's Ubuntu runners have them.
