#!/bin/bash
# TinyOffice - Railway Deployment Script
# Run this script to deploy the API to Railway.app

set -e

echo "🚀 TinyOffice - Railway Deployment Script"
echo "========================================="

# Check if railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "Installing Railway CLI..."
    npm install -g @railway/cli
fi

# Check if logged in
echo "🔐 Checking Railway authentication..."
railway whoami || { echo "Please login first: railway login"; exit 1; }

# Check if project exists
echo "📦 Checking project..."
if railway project list | grep -q "tiny-office-api"; then
    echo "Project exists, linking..."
    railway link tiny-office-api
else
    echo "Creating new project..."
    railway init --name tiny-office-api
fi

# Set environment variables
echo "🔧 Setting environment variables..."
# Note: Set these in Railway dashboard or use railway variables set

# Deploy
echo "🚀 Deploying to Railway..."
railway up --detach

echo ""
echo "✅ Deployment initiated!"
echo "Check status: railway logs"
echo "Get URL: railway domain"
EOF
chmod +x /workspace/tiny-office-dev/dev-copy/deploy-railway.sh
