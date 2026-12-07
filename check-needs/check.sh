#!/usr/bin/env bash
# Fails unless every job in $NEEDS, the gate's `toJSON(needs)`, succeeded, counting each matrix leg on its own.
set -euo pipefail

if [ "$(jq 'length' <<< "${NEEDS}")" -eq 0 ]; then
  echo "::error::needs is empty. Pass toJSON(needs) from a job that has needs."
  exit 1
fi
errors="$(jq -r 'to_entries[] | select(.value.result != "success") | "\(.key): \(.value.result)"' <<< "${NEEDS}")"

# Retries a server or network error, such as the HTTP 504 that once failed a gate; a 4xx will not clear.
api() {
  local out try err="${RUNNER_TEMP}/check-needs-gh-error"
  for try in 1 2 3; do
    if out="$(gh api "$@" 2> "${err}")"; then
      printf '%s\n' "${out}"
      return
    fi
    grep -q 'HTTP 4[0-9][0-9]' "${err}" && break
    [ "${try}" -eq 3 ] || sleep 5
  done
  echo "::error::gh api ${*: -1} failed: $(paste -sd " " "${err}")" >&2
  return 1
}

# `needs` reports a matrix as `success` even when a leg was cancelled before it started.
if [ -z "${errors}" ]; then
  # GITHUB_WORKFLOW_REF is `owner/repo/<path>@<ref>`.
  ref="${GITHUB_WORKFLOW_REF%%@*}"
  path="${ref#*/*/}"
  repo="${ref%"/${path}"}"

  workflow="${RUNNER_TEMP}/check-needs-workflow.json"
  api -H 'Accept: application/vnd.github.raw+json' \
    "repos/${repo}/contents/${path}?ref=${GITHUB_WORKFLOW_SHA}" \
    | yq -o=json '.jobs' > "${workflow}"

  report="$(
    api --paginate --slurp \
      "repos/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}/attempts/${GITHUB_RUN_ATTEMPT}/jobs?per_page=100" \
      | jq -f "${GITHUB_ACTION_PATH}/check.jq" --slurpfile workflow "${workflow}"
  )"
  jq -r '.judged[] | "\(.name): \(.conclusion)"' <<< "${report}"
  errors="$(jq -r '.errors[]' <<< "${report}")"
fi

if [ -n "${errors}" ]; then
  echo "::error::${errors//$'\n'/$'\n'::error::}"
  exit 1
fi
