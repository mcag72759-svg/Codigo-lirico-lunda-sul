#!/bin/sh
set -eu
cat transfer/source-00.b64 transfer/source-01.b64 transfer/source-02.b64 transfer/source-03.b64 transfer/source-04.b64 transfer05fix/part-*.b64 transfer/source-06.b64 transfer/source-07.b64 transfer/source-08.b64 transfer/source-09.b64 transfer10fix/part-*.b64 | base64 -d > /tmp/clls-source.tar.gz
tar -xzf /tmp/clls-source.tar.gz -C .
npm install --no-audit --no-fund
