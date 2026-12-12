#!/bin/sh
set -eu

# Preserve this installer while replacing the stale repository snapshot.
cp "$0" /tmp/clls-deploy-install.sh

archive=/tmp/clls-source.tar.gz
work=/tmp/clls-clean-source
rm -rf "$work"
mkdir -p "$work"

# Reassemble and validate the source archive before touching the checkout.
cat transfer/source-00.b64 transfer/source-01.b64 transfer/source-02.b64 transfer/source-03.b64 transfer/source-04.b64 transfer05fix/part-*.b64 transfer/source-06.b64 transfer/source-07.b64 transfer/source-08.b64 transfer/source-09.b64 transfer10fix/part-*.b64 | base64 -d > "$archive"
tar -tzf "$archive" >/dev/null
tar -xzf "$archive" -C "$work"

# Remove every stale file from the old branch but retain Git's checkout metadata.
find . -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} +
cp -a "$work"/. .

# Prefer the supplied lockfile; fall back only if the transfer archive omitted it.
if [ -f package-lock.json ]; then
  npm ci --no-audit --no-fund
else
  npm install --no-audit --no-fund
fi
