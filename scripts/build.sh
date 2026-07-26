#!/usr/bin/env bash
# Butun stack tayyorlash (office.myteacher.uz uslubi: bitta backend frontend+API beradi).
# Frontendlar toza HTML/CSS/JS — build kerak emas, faqat backend/public ga nusxalanadi.
#   viewer -> backend/public/viewer/ (/viewer)
#   admin  -> backend/public/admin/  (/admin)
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "==> Frontendlarni nusxalash (viewer, admin)"
rm -rf "$ROOT/backend/public"
mkdir -p "$ROOT/backend/public/viewer" "$ROOT/backend/public/admin"
cp -R "$ROOT/viewer/." "$ROOT/backend/public/viewer/"
cp -R "$ROOT/admin/." "$ROOT/backend/public/admin/"

echo "==> Backend build"
cd "$ROOT/backend" && npm ci && npm run build

echo "==> Tayyor: backend/public (viewer+admin) + backend/dist (server)"
