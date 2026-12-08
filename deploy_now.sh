#!/bin/bash
# Deploy now - minimal script for CI/CD

set -euo pipefail

npm ci --omit=dev
cd "Team Hearth" && npm ci --omit=dev && npm run build && cd ..
cd worker && npm ci --omit=dev && npm run build && cd ..

npm test
cd worker && npm test && cd ..

echo "All checks passed."
