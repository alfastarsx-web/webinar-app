#!/usr/bin/env bash
# Butun stack build (office.myteacher.uz uslubi: bitta backend frontend+API beradi).
# Viewer -> backend/public/ , Admin -> backend/public/admin/ , backend -> backend/dist/
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "==> Viewer build (base /)"
cd "$ROOT/viewer" && npm ci && npm run build -- --base /

echo "==> Admin build (base /admin/)"
cd "$ROOT/admin" && npm ci && npm run build -- --base /admin/

echo "==> backend/public yig'ish"
rm -rf "$ROOT/backend/public"
mkdir -p "$ROOT/backend/public/admin"
cp -R "$ROOT/viewer/dist/." "$ROOT/backend/public/"
cp -R "$ROOT/admin/dist/." "$ROOT/backend/public/admin/"

echo "==> Backend build"
cd "$ROOT/backend" && npm ci && npm run build

echo "==> Tayyor: backend/public (frontend) + backend/dist (server)"
