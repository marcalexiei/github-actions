#!/usr/bin/env bash
# Creates a tag and a GitHub release for each version approved on npm, on the commit it was built from.
set -euo pipefail

registry="${NPM_REGISTRY:-https://registry.npmjs.org}"
repository_url="${GITHUB_SERVER_URL:-https://github.com}/${GITHUB_REPOSITORY}"
work="$(mktemp -d)"
trap 'rm -rf "${work}"' EXIT

case "${DRY_RUN:-false}" in
  true | false) ;;
  *)
    echo "::error::dry-run must be true or false, not '${DRY_RUN}'."
    exit 1
    ;;
esac

if [ "$(git rev-parse --is-shallow-repository)" = true ]; then
  echo "::error::Check out with fetch-depth: 0: the tags and the published commits are read from the history."
  exit 1
fi

# Prints the HTTP status (`000` if no answer) and saves the body to $2.
npm_get() {
  curl --silent --show-error --retry 2 --retry-all-errors --max-time 30 \
    --output "$2" --write-out '%{http_code}' "${registry}/$1" || true
}

# Prints `<commit> <repository>` from the npm provenance, or nothing if there is none.
provenance() {
  local body="${work}/attestations.json" status
  status="$(npm_get "-/npm/v1/attestations/$1" "${body}")"
  [ "${status}" != 404 ] || return 0
  if [ "${status}" != 200 ]; then
    echo "::error::$1: npm answered ${status} for its attestations" >&2
    return 1
  fi
  jq -r 'first(.attestations[] | select(.predicateType == "https://slsa.dev/provenance/v1")
      | .bundle.dsseEnvelope.payload // empty)
    | @base64d | fromjson | .predicate.buildDefinition
    | "\(first(.resolvedDependencies[].digest.gitCommit // empty) // "") \(.externalParameters.workflow.repository // "")"' \
    "${body}"
}

# Prints the `## <version>` section of the changelog, like changesets/action.
# awk reads all the input: stopping early breaks `git show` (SIGPIPE).
changelog_entry() {
  git show "$1:$2/CHANGELOG.md" 2> /dev/null | awk -v heading="## $3" '
    { sub(/\r$/, "") }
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

public_packages=()
while IFS= read -r -d '' manifest; do
  read -r name version < <(jq -r 'select(.private != true and .name and .version) | "\(.name) \(.version)"' "${manifest}") || continue
  public_packages+=("${name} ${version} ${manifest}")
done < <(git ls-files -z -- 'package.json' '*/package.json')

for package in ${public_packages[@]+"${public_packages[@]}"}; do
  read -r name version manifest <<< "${package}"
  spec="${name}@${version}"
  # Also for a single package: older releases may carry its name.
  grep -qxF "${spec}" <<< "${tags}" && continue
  tag="${spec}"
  if [ "${#public_packages[@]}" -eq 1 ]; then
    tag="v${version}"
    grep -qxF "${tag}" <<< "${tags}" && continue
  fi

  status="$(npm_get "${name}/${version}" "${work}/version.json")"
  if [ "${status}" = 404 ]; then
    problems+=("${spec} is not on npm yet: approve it, then run this again")
    continue
  fi
  if [ "${status}" != 200 ]; then
    echo "::error::${spec}: npm answered ${status}"
    exit 1
  fi

  found="$(provenance "${spec}")"
  commit=
  built_in=
  read -r commit built_in <<< "${found}" || true
  dir="$(dirname "${manifest}")"
  # The signature is not checked, so check the commit carefully.
  if ! [[ "${commit}" =~ ^[0-9a-f]{40}$ ]]; then
    problems+=("${spec} has no provenance naming a commit: tag it by hand")
  elif [ "${built_in}" != "${repository_url}" ]; then
    problems+=("${spec} was built in '${built_in}', not ${repository_url}")
  elif ! git merge-base --is-ancestor "${commit}" HEAD 2> /dev/null; then
    problems+=("${spec} was published from ${commit}, which is not on this branch")
  elif [ "$(git show "${commit}:${manifest}" 2> /dev/null | jq -r '.version // empty')" != "${version}" ]; then
    problems+=("${spec} was published from ${commit}, where ${manifest} is not at ${version}")
  elif ! changelog_entry "${commit}" "${dir}" "${version}" > "${work}/${#releases[@]}.md"; then
    problems+=("${spec}: ${dir}/CHANGELOG.md has no ${version} entry at ${commit}")
  else
    releases+=("${tag} ${commit} ${name} ${version}")
  fi
done

if [ "${#problems[@]}" -gt 0 ]; then
  printf '::error::%s\n' "Nothing was tagged:" "${problems[@]}"
  exit 1
fi

# If one release fails, create the others and fail at the end.
packages='[]'
failed=0
# Safe with an empty array in bash 3.2 (macOS).
for index in ${releases[@]+"${!releases[@]}"}; do
  read -r tag commit name version <<< "${releases[${index}]}"
  if [ "${DRY_RUN:-false}" = true ]; then
    echo "Would tag ${tag} at ${commit}"
    continue
  fi
  echo "Tagging ${tag} at ${commit}"
  prerelease=
  [[ "${version}" != *-* ]] || prerelease=--prerelease
  if gh release create "${tag}" --repo "${GITHUB_REPOSITORY}" --target "${commit}" --title "${tag}" \
    ${prerelease:+"${prerelease}"} --notes-file "${work}/${index}.md"; then
    packages="$(jq -c --arg name "${name}" --arg version "${version}" '. + [{ name: $name, version: $version }]' <<< "${packages}")"
  else
    echo "::error::Could not create the release ${tag}: run this again to retry it."
    failed=1
  fi
done

{
  echo "published=$([ "${packages}" != '[]' ] && echo true || echo false)"
  echo "published-packages=${packages}"
} >> "${GITHUB_OUTPUT:-/dev/null}"
exit "${failed}"
