#!/bin/sh
set -eu

# Preserve this installer while replacing the stale repository snapshot.
cp "$0" /tmp/clls-deploy-install.sh

# Rebuild the exact source tree in an isolated directory first.
archive=/tmp/clls-source.tar.gz
work=/tmp/clls-clean-source
mkdir -p "$work"
cat transfer/source-00.b64 transfer/source-01.b64 transfer/source-02.b64 transfer/source-03.b64 transfer/source-04.b64 transfer05fix/part-*.b64 transfer/source-06.b64 transfer/source-07.b64 transfer/source-08.b64 transfer/source-09.b64 transfer10fix/part-*.b64 | base64 -d > "$archive"
tar -tzf "$archive" >/dev/null
tar -xzf "$archive" -C "$work"

# Remove every stale file from the old branch but retain Git's checkout metadata.
find . -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} +
cp -a "$work"/. .

# Install exactly the lockfile-declared dependency graph from the reconstructed ZIP.
npm ci --no-audit --no-fund
