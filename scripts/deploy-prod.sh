#!/usr/bin/env bash
# Ships origin/main to production as version vX.Y.Z (the "Deploy prod" T3 Code
# script runs it). It suggests the next version from the commits since the
# last tag, tags origin/main once the publisher confirms, pushes the tag, then
# fires the site's "manual-prod" build hook (apps/web/netlify.toml skips every
# other production build).
#
# The tag goes up before the build: a failed build burns its number, and the
# next run suggests the one after it. The suggestion is never a major; type it
# by hand (1.0.0 at launch). Spec: issue #211.
set -euo pipefail

site=02d82794-398e-4747-ab50-f01513d2b217
first=0.1.0

hook=$(netlify api listSiteBuildHooks --data "{\"site_id\":\"$site\"}" |
  node -e 'const h=JSON.parse(require("fs").readFileSync(0)).find(h=>h.title==="manual-prod");if(!h)process.exit(1);console.log(h.url)') ||
  { echo 'No "manual-prod" build hook on the zenvie site (or netlify CLI not logged in).'; exit 1; }

git fetch -q --tags origin main
head=$(git rev-parse origin/main)

# The hook builds the branch's tip, not a commit: stop when main moved since
# the fetch, or the build would ship a commit its tag does not point at.
main_unmoved() {
  [ "$(git ls-remote origin refs/heads/main | cut -f1)" = "$head" ] ||
    { echo 'origin/main moved while you answered: run it again.'; exit 1; }
}

build() {
  curl -fsS -X POST -d '{}' "$hook?trigger_title=deploy+$1"
  echo "Production build of $1 started: https://app.netlify.com/projects/zenvie/deploys"
}

if last=$(git describe --tags --abbrev=0 --match 'v[0-9]*.[0-9]*.[0-9]*' --exclude 'v*-*' "$head" 2>/dev/null); then
  subjects=$(git log --format=%s "$last..$head")
  if [ -z "$subjects" ]; then
    # A failed hook call or build leaves the tag up with nothing shipped: build it again.
    printf 'origin/main is already %s. Build %s again? [y/N] ' "$last" "$last"
    read -r again || { echo 'No answer on stdin.'; exit 1; }
    [ "$again" = y ] || { echo 'Cancelled.'; exit 1; }
    git ls-remote --exit-code -q origin "refs/tags/$last" >/dev/null ||
      { echo "$last is not on origin: delete it (git tag -d $last) and run it again."; exit 1; }
    main_unmoved
    build "$last"
    exit 0
  fi
  IFS=. read -r major minor patch <<<"${last#v}"
  # A feat commit (`feat:`, `feat(scope):`, `feat!:`) gives a minor, anything else a patch.
  if grep -Eq '^feat(\([^)]*\))?!?:' <<<"$subjects"; then
    suggested="$major.$((minor + 1)).0"
  else
    suggested="$major.$minor.$((patch + 1))"
  fi
  echo "Since $last:"
  git log --format='  %h %s' "$last..$head"
else
  suggested=$first
  echo 'No version tag yet.'
fi

echo 'Enter takes the suggested version; type another to override it, Ctrl-C to cancel.'
printf 'Deploy origin/main (%s) to production as version [%s]: ' "$(git log -1 --format='%h %s' "$head")" "$suggested"
read -r answer || { echo 'No answer on stdin.'; exit 1; }
version=${answer:-$suggested}
version=${version#v}
[[ $version =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]] || { echo "Not a version (X.Y.Z): $version"; exit 1; }
tag="v$version"
git rev-parse -q --verify "refs/tags/$tag" >/dev/null && { echo "$tag already exists."; exit 1; }

main_unmoved
# A tag left local would become the next run's last version: drop it unless the push lands.
trap 'git tag -d "$tag" >/dev/null 2>&1; exit 130' INT TERM
git tag -a "$tag" -m "$tag" "$head"
git push -q origin "refs/tags/$tag" || { git tag -d "$tag" >/dev/null; echo "Could not push $tag."; exit 1; }
trap - INT TERM
echo "Tagged $tag on $(git rev-parse --short "$head") and pushed it."

build "$tag"
