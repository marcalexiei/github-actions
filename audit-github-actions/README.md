# `audit-github-actions`

Runs [zizmor](https://github.com/zizmorcore/zizmor) and [arbitre](https://github.com/jdx/arbitre) on the repository.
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
      uses: marcalexiei/github-actions/audit-github-actions@f19f1e45598d20d762f7b3f1d2df341989616897 # v5.2.0
```

- Give it a job of its own: its checkout wipes what earlier steps left in the workspace.
- It is meant for `push` and `pull_request`; on other events it audits the ref the event checks out, for `pull_request_target` the base branch.
- `paths` takes space-separated git pathspecs, `.github` by default, e.g. `.github */action.yml`.
- arbitre reads `.github/arbitre.yaml`, if present.
- arbitre still runs when zizmor fails, so one run reports both.
