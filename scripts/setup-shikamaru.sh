#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CORN_ROOT="$ROOT_DIR/widget_documentation/cornucopia"
CORN_GIT_URL="git@github.com:mataharibiz/cornucopia.git"

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Required command not found: $1" >&2
    exit 1
  fi
}

require_cmd git
require_cmd npm
require_cmd flutter

echo "Installing Shikamaru npm dependencies..."
cd "$ROOT_DIR"
npm install

mkdir -p "$ROOT_DIR/widget_documentation"

if [ ! -d "$CORN_ROOT/.git" ]; then
  if [ -e "$CORN_ROOT" ] && [ ! -d "$CORN_ROOT/.git" ]; then
    echo "Path exists but is not a git repository: $CORN_ROOT" >&2
    exit 1
  fi

  echo "Cloning Cornucopia into widget_documentation/cornucopia..."
  git clone "$CORN_GIT_URL" "$CORN_ROOT"
else
  echo "Cornucopia repository already exists. Skipping clone."
fi

echo "Running flutter pub get..."
cd "$CORN_ROOT"
flutter pub get

echo "Building Cornucopia web..."
flutter build web

echo "Syncing Cornucopia web build into Shikamaru public assets..."
cd "$ROOT_DIR"
npm run sync:cornucopia:web

echo "Setup completed."
