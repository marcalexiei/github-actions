# `audit-github-actions`

Runs [zizmor](https://github.com/zizmorcore/zizmor) and [jactionlint](https://github.com/jdx/jactionlint) on the repository.
On a pull request it runs them only when one of `paths` changed; on any other event, always.

```yml
github-actions-audit:
  name: GitHub Actions audit
  runs-on: ubuntu-26.04
  timeout-minutes: 5
  permissions:
    contents: read # required to check out the repository
  steps:
    - name: Audit GitHub Actions
      uses: marcalexiei/github-actions/audit-github-actions@ca12eedd13dfae68453cddabb907892cc76994a7 # v4.2.2
```

- Give it a job of its own: its checkout wipes what earlier steps left in the workspace.
- It is meant for `push` and `pull_request`; on other events it audits the ref the event checks out, for `pull_request_target` the base branch.
- `paths` takes space-separated git pathspecs, `.github` by default, e.g. `.github */action.yml`.
- jactionlint reads `.github/jactionlint.yaml`, if present.
- jactionlint still runs when zizmor fails, so one run reports both.
