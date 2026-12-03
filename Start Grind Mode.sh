#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  if [ -x "$HOME/.local/node22/bin/node" ]; then
    PATH="$HOME/.local/node22/bin:$PATH"
    export PATH
  else
    printf 'Install Node.js 22.16 or newer from https://nodejs.org/en/download, then reopen this launcher.\n'
    exit 1
  fi
fi
printf 'YOUR GRIND MODE\n'
exec node scripts/launch.cjs start
