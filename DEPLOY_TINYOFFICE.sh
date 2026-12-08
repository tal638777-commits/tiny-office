#!/bin/bash
# Tiny Office Deployment Script

set -euo pipefail

echo "=== Tiny Office Deployment ==="

command -v node >/dev/null 2>&1 || { echo "Node.js is required but not installed."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "npm is required but not installed."; exit 1; }

echo "Installing dependencies..."
npm install

echo "Building frontend..."
cd "Team Hearth" && npm install && npm run build && cd ..

echo "Building worker..."
cd worker && npm install && npm run build && cd ..

echo "=== Build complete ==="
echo "Run 'npm start' to launch the Electron app"
echo "Run 'npm run start:server' for headless backend"
echo "Run 'cd worker && npm run dev' for Worker development"
