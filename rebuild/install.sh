#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
PARTS="$ROOT/.source-parts"
mkdir -p "$PARTS"

decode_direct() {
  local name="$1" expected="$2"
  base64 -d "$PARTS/$name.b64" > "$PARTS/$name.tar.gz"
  printf '%s  %s\n' "$expected" "$PARTS/$name.tar.gz" | sha1sum -c -
}

decode_parts() {
  local name="$1" pieces="$2" expected="$3"
  local files=()
  for ((i=0;i<pieces;i++)); do
    printf -v part '%02d' "$i"
    files+=("$PARTS/$name.part-$part")
  done
  cat "${files[@]}" | base64 -d > "$PARTS/$name.tar.gz"
  printf '%s  %s\n' "$expected" "$PARTS/$name.tar.gz" | sha1sum -c -
}

decode_direct "00-config" "377cdfe9505b6ff70ac696f3d970de146a49cac3"
decode_direct "01-app-site" "3761973b634f6450d0d1749b527a4bd22707efe3"
decode_parts "02-app-access" 3 "75e0defddca6a6471a3851138108dd1defaa232d"
decode_parts "03-app-actions-api" 7 "c063da1a25979a4b2fed82fe06735ca480da0691"
decode_parts "04-components" 7 "e020111cc9715068dae2427a42d67484b96f4f34"
decode_parts "05-db" 2 "7fdfec7a7430d6a0f812a9d76c4196eb5dc93775"
decode_parts "06-lib-algorithms" 7 "a0e8421576e6d46e0a73c0359e57a8c1d346d901"
decode_direct "07-lib-rest" "ba0fd516d9da5c1679e2dbc16a85a99218d6e89a"
decode_direct "08-drizzle" "f1434b7f30840e584a6763767dfadd9ac53a8bd6"
decode_direct "09-docs-tests" "05383f3a65570227824667f0232856c06733e217"

for name in 00-config 01-app-site 02-app-access 03-app-actions-api 04-components 05-db 06-lib-algorithms 07-lib-rest 08-drizzle 09-docs-tests; do
  tar -tzf "$PARTS/$name.tar.gz" >/dev/null
  tar -xzf "$PARTS/$name.tar.gz" -C "$ROOT"
done

test -f "$ROOT/package.json"
echo "Código Lírico source restored and verified."
