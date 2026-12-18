#!/bin/sh
set -eu
cd "$(dirname "$0")"
../frontend/node_modules/.bin/tsc ../frontend/src/lib/floorplan/vectorize.ts --target es2020 --module commonjs --skipLibCheck --outDir vector-build
