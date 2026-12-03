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

if last=$(git describe --tags --abbrev=0 --match 'v[0-9]*.[0-9]*.[0-9]*' "$head" 2>/dev/null); then
  subjects=$(git log --format=%s "$last..$head")
  [ -n "$subjects" ] || { echo "origin/main is already $last: nothing to ship."; exit 1; }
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
read -r answer
version=${answer:-$suggested}
version=${version#v}
[[ $version =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]] || { echo "Not a version (X.Y.Z): $version"; exit 1; }
tag="v$version"
git rev-parse -q --verify "refs/tags/$tag" >/dev/null && { echo "$tag already exists."; exit 1; }

git tag -a "$tag" -m "$tag" "$head"
git push -q origin "refs/tags/$tag" || { git tag -d "$tag" >/dev/null; echo "Could not push $tag."; exit 1; }
echo "Tagged $tag on $(git rev-parse --short "$head") and pushed it."

curl -fsS -X POST -d '{}' "$hook?trigger_title=deploy+$tag"
echo "Production build of $tag started: https://app.netlify.com/projects/zenvie/deploys"
