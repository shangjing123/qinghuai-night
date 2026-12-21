#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  print '请安装 Node.js 20.19 或更高版本，或直接编辑 .env.local。'
  exit 1
fi
exec node scripts/configure-key.mjs
