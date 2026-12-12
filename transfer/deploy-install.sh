#!/bin/sh
set -eu

# Preserve the installer and test sources that were separately restored to this branch.
cp "$0" /tmp/clls-deploy-install.sh
extra_tests=/tmp/clls-extra-tests
rm -rf "$extra_tests"
if [ -d transfer/extra-tests/tests ]; then
  mkdir -p "$extra_tests"
  cp -a transfer/extra-tests/tests "$extra_tests/tests"
fi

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

# Restore test files that were omitted from the old chunked transfer archive.
if [ -d "$extra_tests/tests" ]; then
  rm -rf tests
  cp -a "$extra_tests/tests" ./tests
fi

echo "Release source root: $source_root"
echo "Release file count: $(find . -type f ! -path './.git/*' | wc -l)"
echo "Application source files: $(find src -type f 2>/dev/null | wc -l)"
echo "Restored test files: $(find tests -type f \( -name '*.test.ts' -o -name '*.spec.ts' \) 2>/dev/null | wc -l)"
find tests -maxdepth 2 -type f 2>/dev/null | sort || true

# Prefer the supplied lockfile; fall back only if the archive omitted it.
if [ -f package-lock.json ]; then
  npm ci --no-audit --no-fund
else
  npm install --no-audit --no-fund
fi
