#!/bin/bash
# Complete deployment script for Tiny Office

set -euo pipefail

REPO_URL="https://github.com/tal638777-commits/tiny-office.git"
BRANCH="main"

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

log() { echo -e "${GREEN}[$(date '+%H:%M:%S')]${NC} $*"; }
error() { echo -e "${RED}[$(date '+%H:%M:%S')]${NC} $*"; }

log "Starting complete deployment..."

if [ -d "tiny-office" ]; then
  log "Updating existing repository..."
  cd tiny-office
  git fetch origin
  git reset --hard origin/$BRANCH
else
  log "Cloning repository..."
  git clone -b $BRANCH $REPO_URL
  cd tiny-office
fi

log "Installing root dependencies..."
npm install

log "Installing Team Hearth dependencies..."
cd "Team Hearth" && npm install && cd ..

log "Installing Worker dependencies..."
cd worker && npm install && cd ..

log "Building frontend..."
cd "Team Hearth" && npm run build && cd ..

log "Building Worker..."
cd worker && npm run build && cd ..

log "Running tests..."
npm test
cd worker && npm test && cd ..

log "=== Deployment preparation complete ==="
log "Next steps:"
log "1. Set environment variables on Render/Cloudflare"
log "2. Deploy to Render: connect repo, build: 'npm run build:render', start: 'npm run start:server'"
log "3. Deploy Worker: cd worker && npm run deploy"
log "4. Build Electron app: npm run build"
