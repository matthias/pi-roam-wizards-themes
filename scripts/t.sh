#!/bin/sh
# Test files. The page's tests need a Chrome or Chromium: CHROMIUM_BIN, else the Mac's.
cd "$(dirname "$0")/.." || exit 1
node -e 'process.exit(process.versions.node >= "26.15.1" ? 0 : 1)' || PATH="$HOME/.nvm/versions/node/v26.15.1/bin:$PATH"
: "${CHROMIUM_BIN:=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
export PATH CHROMIUM_BIN
exec node --disable-warning=ExperimentalWarning --import @earendil-works/pi-roam/v1/testing/register --test --test-concurrency=1 --test-timeout=120000 --test-force-exit "$@"
