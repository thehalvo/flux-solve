#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ -x /opt/homebrew/opt/node@22/bin/node ]; then
  export PATH="/opt/homebrew/opt/node@22/bin:$PATH"
fi
node -e 'const [major, minor]=process.versions.node.split(".").map(Number); if (major < 22 || (major===22 && minor<14)) { console.error("Flux Solve needs Node 22.14 or newer."); process.exit(1) }'
if [ ! -x node_modules/.bin/tsc ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm ci --no-fund
fi
case "${1:-serve}" in
  serve) npm run build && exec node build/server/main.js ;;
  start) exec node build/server/main.js ;;
  test) npm test ;;
  check|submit|verify)
    if [ "$1" = check ] && [ "$#" = 1 ]; then
      exec npm run check
    fi
    exec node --import tsx tools/submit.ts "$@"
    ;;
  build) npm run build ;;
  ui) npm run build && npm run test:ui ;;
  *) echo "Usage: ./flux [serve|start|build|check|test|ui|verify KEY FILE|check ID|submit ID DIGEST]" >&2; exit 1 ;;
esac
