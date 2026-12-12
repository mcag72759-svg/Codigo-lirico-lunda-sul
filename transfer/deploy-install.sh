#!/bin/sh
set -eu

# Preserve installer and source files omitted by the chunked transport archive.
cp "$0" /tmp/clls-deploy-install.sh
extra=/tmp/clls-release-extras
rm -rf "$extra"
mkdir -p "$extra"
[ ! -d transfer/extra-tests/tests ] || cp -a transfer/extra-tests/tests "$extra/tests"
[ ! -f transfer/extra-tests/vitest.config.mts ] || cp transfer/extra-tests/vitest.config.mts "$extra/vitest.config.mts"
[ ! -f transfer/extra-tests/drizzle/meta/_journal.json ] || {
  mkdir -p "$extra/drizzle/meta"
  cp transfer/extra-tests/drizzle/meta/_journal.json "$extra/drizzle/meta/_journal.json"
}

archive=/tmp/clls-source.tar.gz
work=/tmp/clls-clean-source
rm -rf "$work"
mkdir -p "$work"

# Reassemble and validate the source archive before touching the checkout.
cat transfer/source-00.b64 transfer/source-01.b64 transfer/source-02.b64 transfer/source-03.b64 transfer/source-04.b64 transfer05fix/part-*.b64 transfer/source-06.b64 transfer/source-07.b64 transfer/source-08.b64 transfer/source-09.b64 transfer10fix/part-*.b64 | base64 -d > "$archive"
tar -tzf "$archive" >/dev/null
tar -xzf "$archive" -C "$work"

# Use the actual project root regardless of whether the archive has one wrapper directory.
source_root="$work"
if [ ! -f "$source_root/package.json" ]; then
  package_path=$(find "$work" -mindepth 2 -maxdepth 4 -type f -name package.json -print -quit)
  if [ -z "$package_path" ]; then
    echo "ERROR: package.json not found in verified source archive"
    find "$work" -maxdepth 4 -type f -print | head -100
    exit 1
  fi
  source_root=$(dirname "$package_path")
fi

# Remove stale files from the old branch but retain Git's checkout metadata.
find . -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} +
cp -a "$source_root"/. .

# Restore test/configuration metadata omitted by the earlier chunked transport.
[ ! -d "$extra/tests" ] || { rm -rf tests; cp -a "$extra/tests" ./tests; }
[ ! -f "$extra/vitest.config.mts" ] || cp "$extra/vitest.config.mts" ./vitest.config.mts
[ ! -f "$extra/drizzle/meta/_journal.json" ] || {
  mkdir -p drizzle/meta
  cp "$extra/drizzle/meta/_journal.json" drizzle/meta/_journal.json
}

echo "Release source root: $source_root"
echo "Release file count: $(find . -type f ! -path './.git/*' | wc -l)"
echo "Application source files: $(find src -type f 2>/dev/null | wc -l)"
echo "Restored test files: $(find tests -type f \( -name '*.test.ts' -o -name '*.spec.ts' \) 2>/dev/null | wc -l)"
test -f vitest.config.mts && echo "Vitest config: present"
test -f drizzle/meta/_journal.json && echo "Drizzle journal: present"

# Prefer the supplied lockfile; fall back only if the archive omitted it.
if [ -f package-lock.json ]; then
  npm ci --no-audit --no-fund
else
  npm install --no-audit --no-fund
fi
