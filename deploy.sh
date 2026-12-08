#!/bin/bash
# Quick deployment script

set -euo pipefail

log() { echo "[$(date '+%H:%M:%S')] $*"; }

log "Installing dependencies..."
npm install
cd "Team Hearth" && npm install && cd ..
cd worker && npm install && cd ..

log "Building frontend..."
cd "Team Hearth" && npm run build && cd ..

log "Building worker..."
cd worker && npm run build && cd ..

log "Running tests..."
npm test
cd worker && npm test && cd ..

log "Build complete. Ready for deployment."
