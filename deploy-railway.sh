#!/bin/bash
# Deploy to Railway

set -euo pipefail

log() { echo "[$(date '+%H:%M:%S')] $*"; }

log "Deploying to Railway..."

railway up --detach

log "Deployment triggered. Check Railway dashboard for status."
