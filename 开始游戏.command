#!/bin/zsh
cd "$(dirname "$0")" || exit 1
rules_runtime="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies"
if [[ -x "$rules_runtime/node/bin/node" ]]; then
  export PATH="$rules_runtime/node/bin:$rules_runtime/bin/fallback:$PATH"
fi
if ! command -v node >/dev/null 2>&1; then
  print '未找到 Node.js。请安装 Node.js 20.19 或更新版本后重新打开。'
  open 'https://nodejs.org/en/download'
  exit 1
fi
if command -v npm >/dev/null 2>&1; then
  export RULES_PACKAGE_MANAGER='npm'
elif command -v pnpm >/dev/null 2>&1; then
  export RULES_PACKAGE_MANAGER='pnpm'
fi
exec node scripts/launch.mjs
