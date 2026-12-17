#!/usr/bin/env bash
# Tags each version approved on npm at the commit its provenance names, and creates its GitHub release.
# Tags nothing while one is still staged, has no provenance, or was published from a commit off this branch.
set -euo pipefail

registry="${NPM_REGISTRY:-https://registry.npmjs.org}"
work="$(mktemp -d)"
trap 'rm -rf "${work}"' EXIT

if [ "$(git rev-parse --is-shallow-repository)" = true ]; then
  echo "::error::Check out with fetch-depth: 0: the tags and the published commits are read from the history."
  exit 1
fi

# Prints the HTTP status; the body goes to $2.
npm_get() {
  curl --silent --show-error --retry 2 --output "$2" --write-out '%{http_code}' "${registry}/$1"
}

# pnpm sends no `gitHead`, so the commit is read from the SLSA provenance.
published_commit() {
  local body="${work}/attestations.json"
  [ "$(npm_get "-/npm/v1/attestations/$1" "${body}")" = 200 ] || return 0
  jq -r '.attestations[] | select(.predicateType == "https://slsa.dev/provenance/v1")
    | .bundle.dsseEnvelope.payload' "${body}" \
    | head -n 1 \
    | base64 --decode \
    | jq -r '[.predicate.buildDefinition.resolvedDependencies[].digest.gitCommit // empty][0] // empty'
}

# The section under `## <version>`, as changesets/action puts it in a release.
# awk reads to the end: exiting early would fail `git show` with SIGPIPE under pipefail.
changelog_entry() {
  git show "$1:$2/CHANGELOG.md" 2> /dev/null | awk -v heading="## $3" '
    $0 == heading { found = 1; next }
    found && /^## / { done = 1 }
    found && !done { lines[++n] = $0 }
    END {
      if (!found) exit 1
      first = 1; while (first <= n && lines[first] == "") first++
      last = n; while (last >= first && lines[last] == "") last--
      for (i = first; i <= last; i++) print lines[i]
    }'
}

problems=()
releases=()
tags="$(git tag --list)"

while IFS= read -r -d '' manifest; do
  read -r name version < <(jq -r 'select(.private != true and .name and .version) | "\(.name) \(.version)"' "${manifest}") || continue
  tag="${name}@${version}"
  grep -qxF "${tag}" <<< "${tags}" && continue

  status="$(npm_get "${name}/${version}" "${work}/version.json")"
  if [ "${status}" = 404 ]; then
    problems+=("${tag} is not on npm yet: approve it, then run this again")
    continue
  fi
  [ "${status}" = 200 ] || { echo "::error::${tag}: npm answered ${status}"; exit 1; }

  commit="$(published_commit "${tag}")"
  dir="$(dirname "${manifest}")"
  if [ -z "${commit}" ]; then
    problems+=("${tag} has no provenance, so its commit is unknown: tag it by hand")
  elif ! git merge-base --is-ancestor "${commit}" HEAD 2> /dev/null; then
    problems+=("${tag} was published from ${commit}, which is not on this branch")
  elif ! changelog_entry "${commit}" "${dir}" "${version}" > "${work}/${#releases[@]}.md"; then
    problems+=("${tag}: ${dir}/CHANGELOG.md has no ${version} entry at ${commit}")
  else
    releases+=("${tag} ${commit} ${name} ${version}")
  fi
done < <(git ls-files -z -- 'package.json' '*/package.json')

if [ "${#problems[@]}" -gt 0 ]; then
  printf '::error::%s\n' "Nothing was tagged:" "${problems[@]}"
  exit 1
fi

packages='[]'
# Bash 3.2, as on macOS, takes an empty array under `set -u` for unset.
for index in ${releases[@]+"${!releases[@]}"}; do
  read -r tag commit name version <<< "${releases[${index}]}"
  if [ "${DRY_RUN:-false}" = true ]; then
    echo "Would tag ${tag} at ${commit}"
    continue
  fi
  echo "Tagging ${tag} at ${commit}"
  prerelease=
  [[ "${version}" != *-* ]] || prerelease=--prerelease
  gh release create "${tag}" --repo "${GITHUB_REPOSITORY}" --target "${commit}" --title "${tag}" \
    ${prerelease:+"${prerelease}"} --notes-file "${work}/${index}.md"
  packages="$(jq -c --arg name "${name}" --arg version "${version}" '. + [{ name: $name, version: $version }]' <<< "${packages}")"
done

{
  echo "published=$([ "${packages}" != '[]' ] && echo true || echo false)"
  echo "published-packages=${packages}"
} >> "${GITHUB_OUTPUT:-/dev/null}"
