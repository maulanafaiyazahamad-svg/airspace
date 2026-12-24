#!/usr/bin/env bash
# Puts committed work live and waits until phones can get it.
#
#   tools/release.sh           test, push to main, refresh jsDelivr, wait for GitHub Pages
#   tools/release.sh --check   change nothing, only compare the live site with this copy
#
# Phones reload only when js/version.js changes, so bump it in the same commit as any change to the app, and run tools/build.mjs before it:
# phones get the finished app in dist/.
set -euo pipefail
cd "$(dirname "$0")/.."
SITE=https://maulanafaiyazahamad-svg.github.io/airspace
PURGE=https://purge.jsdelivr.net/gh/maulanafaiyazahamad-svg/airspace@main
APP=(index.html manifest.webmanifest hand_landmarker.task dist css js assets vendor icons)

version() { sed -n 's/.*VERSION = "\(.*\)".*/\1/p'; }
export SITE
# prints every file whose live copy differs from the one here
stale() { printf '%s\n' "$@" | xargs -P 8 -I{} bash -c 'curl -fsS --max-time 90 "$SITE/$1?t=$RANDOM$RANDOM" 2>/dev/null | cmp -s - "$1" || echo "$1"' _ {}; }
reachable() { curl -fsS --max-time 20 -o /dev/null "$SITE/js/version.js"; }

if [ "${1:-}" = "--check" ]; then
  reachable || { echo "This machine can't open $SITE."; exit 1; }
  mapfile -t all < <(git ls-files -- "${APP[@]}")
  old=$(stale "${all[@]}")
  if [ -n "$old" ]; then echo "The live site differs from this copy in:"; echo "$old"; exit 1; fi
  echo "The live site is the same as this copy: $(version < js/version.js), ${#all[@]} files."
  exit 0
fi

[ -z "$(git status --porcelain)" ] || { echo "Commit first: there are changes that are not in a commit."; exit 1; }
git fetch -q origin main
git merge-base --is-ancestor origin/main HEAD || { echo "main has work that is not here. Run: git merge origin/main"; exit 1; }
mapfile -t files < <(git diff --name-only --diff-filter=d origin/main HEAD -- "${APP[@]}")
mapfile -t changed < <(git diff --name-only --diff-filter=M origin/main HEAD -- "${APP[@]}")
if [ ${#files[@]} -gt 0 ]; then
  printf '%s\n' "${files[@]}" | grep -qx js/version.js || { echo "The app changed but js/version.js did not, so phones would not load it. Bump the version."; exit 1; }
  node tools/build.mjs --check || { echo "Not released."; exit 1; }
  node tools/built.js || { echo "Not released."; exit 1; }
  node tools/test.js || { echo "Not released."; exit 1; }
fi
git push -q origin HEAD:main
if [ ${#files[@]} -eq 0 ]; then echo "Pushed. The app itself did not change."; exit 0; fi

# Only files that phones may still have in an old version. Once per file: jsDelivr stops answering when the same file is purged again and again.
for f in "${changed[@]}"; do curl -fsS --max-time 30 -o /dev/null "$PURGE/$f" || echo "jsDelivr was not refreshed for $f. GitHub Pages is asked first, so that is fine."; done
reachable || { echo "Pushed. This machine can't open $SITE to confirm it, but phones will get it within minutes."; exit 0; }
for _ in $(seq 60); do
  old=$(stale "${files[@]}")
  [ -n "$old" ] || { echo "Live: $(version < js/version.js)"; exit 0; }
  sleep 8
done
echo "Pushed, but GitHub Pages still serves the old copy of:"; echo "$old"; exit 1
