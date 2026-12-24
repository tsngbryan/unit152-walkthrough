#!/bin/bash
# Compares this folder with another copy of the repository, about 3 minutes:
#   git worktree add /tmp/before origin/main && bash tools/check/all.sh /tmp/before
# Prints every picture or saved state that changed. A deliberate change shows up here too, so look at the pictures it names.
set -e
here=$(cd "$(dirname "$0")" && pwd); new=$(cd "$here/../.." && pwd); old=$(cd "$1" && pwd); out=${2:-/tmp/check}; rm -rf "$out"
for v in old new; do
  printf '%s\n' 152-7 144-12 150-2 138-30 | xargs -P 4 -I{} node "$here/snap.mjs" "${!v}" "$out/$v" {}
  node "$here/snap.mjs" "${!v}" "$out/$v" 152-28-ph
done
python3 "$here/compare.py" "$out/old" "$out/new"
