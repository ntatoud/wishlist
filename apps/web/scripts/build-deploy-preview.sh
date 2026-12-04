#!/bin/sh
# The Deploy Preview build (apps/web/netlify.toml), run from the repository
# root: gives the preview a Neon branch of production of its own, swaps its
# copy of production for the seed, then builds the app with the branch's URL
# baked in (docs/adr/0007).
set -eu

neon() {
  pnpm --silent dlx neon@9.10.0 --project-id "$NEON_PROJECT_ID" "$@"
}

branch="preview/pr-$REVIEW_ID"
# A preview nobody rebuilds lets its branch expire; each build pushes it back.
expires_at=$(node -e 'console.log(new Date(Date.now() + 7 * 864e5).toISOString())')

if neon branches get "$branch" >/dev/null 2>&1; then
  neon branches set-expiration "$branch" --expires-at "$expires_at" >/dev/null
else
  neon branches create --name "$branch" --parent production \
    --expires-at "$expires_at" >/dev/null
fi

PREVIEW_DATABASE_URL=$(neon connection-string "$branch" --pooled)
export PREVIEW_DATABASE_URL

# The seed signs up the dev Users through the auth module, which imports the
# compiled catalog (src/paraglide is generated, not committed).
pnpm --dir packages/i18n run compile
node apps/server/src/reset-preview-main.ts
pnpm --dir apps/web exec vp build
