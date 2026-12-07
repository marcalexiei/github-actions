# `pin-readme-version`

Points the `uses:` lines in a README at the commit a release tag was cut from, as `@<sha> # <tag>`, so examples are pinned the way they should be copied.
Run it in a workflow triggered by a published release.

```yml
- name: Checkout
  uses: actions/checkout@v7
  with:
    ref: main # a release event checks out the tag
    persist-credentials: false

- name: Pin the examples
  uses: marcalexiei/github-actions/pin-readme-version@202034e58f261f22076013cc79dac8aa57546b57 # v5.0.0
  with:
    tag: ${{ github.event.release.tag_name }}
```

- `files` takes space-separated files or globs, `README.md` by default.
- It pins the workflow's own repository and reads the tag through the API: the job needs `contents: read`, the checkout no credentials.
  A leftover `repository` input is ignored, with only a warning from GitHub.
- It matches `@v0`, `@<sha>` and `@<sha> # vX.Y.Z` alike, with or without a path after the repository.
- It only rewrites the files; commit them or open a pull request in a later step.
