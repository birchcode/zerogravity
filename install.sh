#!/usr/bin/env bash
set -euo pipefail

# ZeroGravity — One-line installer for Google Antigravity
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/birchcode/zerogravity/main/install.sh | bash

REPO_URL="${ZEROGRAVITY_REPO:-https://github.com/birchcode/zerogravity.git}"
INSTALL_DIR="${ZEROGRAVITY_DIR:-$HOME/.zerogravity}"
BRANCH="${ZEROGRAVITY_BRANCH:-main}"

cyan()  { printf "\033[36m%s\033[0m\n" "$*"; }
green() { printf "\033[32m%s\033[0m\n" "$*"; }
dim()   { printf "\033[2m%s\033[0m\n" "$*"; }
err()   { printf "\033[31merror:\033[0m %s\n" "$*" >&2; exit 1; }

command -v git  >/dev/null 2>&1 || err "git is required. Install git and re-run."
command -v node >/dev/null 2>&1 || err "Node.js 22.5+ is required (node:sqlite). Install from https://nodejs.org or via Homebrew."
command -v npm  >/dev/null 2>&1 || err "npm is required."

NODE_MAJOR="$(node -p 'parseInt(process.versions.node.split(".")[0], 10)')"
NODE_MINOR="$(node -p 'parseInt(process.versions.node.split(".")[1], 10)')"
if [ "$NODE_MAJOR" -lt 22 ] || { [ "$NODE_MAJOR" -eq 22 ] && [ "$NODE_MINOR" -lt 5 ]; }; then
  err "Node.js 22.5+ is required (found v$(node -v))."
fi

cyan "Installing ZeroGravity into $INSTALL_DIR..."

if [ -d "$INSTALL_DIR/.git" ]; then
  dim "Updating existing clone..."
  git -C "$INSTALL_DIR" fetch origin "$BRANCH" --depth 1
  git -C "$INSTALL_DIR" checkout -q "$BRANCH"
  git -C "$INSTALL_DIR" reset --hard "origin/$BRANCH"
else
  rm -rf "$INSTALL_DIR"
  git clone --depth 1 --branch "$BRANCH" "$REPO_URL" "$INSTALL_DIR"
fi

cd "$INSTALL_DIR"
dim "Installing dependencies..."
npm ci --omit=optional >/dev/null 2>&1 || npm install --no-audit --no-fund

dim "Building UI bundles..."
npm run build

dim "Registering Antigravity sidebar plugin & thread bridge..."
npm run install-plugin

if [ "$(uname -s)" = "Darwin" ]; then
  dim "Installing always-on macOS background server (LaunchAgent)..."
  node scripts/install-daemon.mjs
  PLIST="$HOME/Library/LaunchAgents/com.zerogravity.server.plist"
  UID_NUM="$(id -u)"
  launchctl bootout "gui/$UID_NUM/com.zerogravity.server" >/dev/null 2>&1 || true
  launchctl bootstrap "gui/$UID_NUM" "$PLIST"
  launchctl kickstart -k "gui/$UID_NUM/com.zerogravity.server" >/dev/null 2>&1 || true
fi

echo ""
green "ZeroGravity installed."
echo "  Web feed:    http://127.0.0.1:4242"
echo "  Antigravity: Open Plugins Manager or click ZeroGravity in the left sidebar"
echo "  Start manually (Linux / non-daemon): cd $INSTALL_DIR && npm start"
echo ""
