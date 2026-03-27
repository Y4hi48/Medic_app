#!/bin/bash

# Safe Git Check Script
# Run this before pulling to see what you'll get

echo "🔍 Checking what would be pulled from remote..."
echo ""

# Get current branch
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
echo "📍 Current branch: $CURRENT_BRANCH"
echo ""

# Fetch latest (doesn't change your files)
echo "📡 Fetching latest from remote..."
git fetch
echo ""

# Check for new commits on remote
echo "📋 New commits on remote:"
NEW_COMMITS=$(git log --oneline HEAD..origin/$CURRENT_BRANCH)
if [ -z "$NEW_COMMITS" ]; then
    echo "✅ No new commits on remote - SAFE TO PUSH DIRECTLY"
else
    echo "$NEW_COMMITS"
fi
echo ""

# Check for changed files on remote
echo "📁 Files changed on remote:"
CHANGED_FILES=$(git diff --name-only HEAD..origin/$CURRENT_BRANCH)
if [ -z "$CHANGED_FILES" ]; then
    echo "✅ No files changed on remote"
else
    echo "$CHANGED_FILES"
fi
echo ""

# Check your local changes
echo "📝 Your local changes:"
git status --porcelain
echo ""

# Check for potential conflicts
echo "⚠️  Potential conflict analysis:"
LOCAL_CHANGED=$(git diff --name-only HEAD)
REMOTE_CHANGED=$(git diff --name-only HEAD..origin/$CURRENT_BRANCH)

# Find overlapping files
CONFLICTS=$(comm -12 <(echo "$LOCAL_CHANGED" | sort) <(echo "$REMOTE_CHANGED" | sort))

if [ -z "$CONFLICTS" ]; then
    echo "✅ No file conflicts detected"
else
    echo "🚨 Potential conflicts in these files:"
    echo "$CONFLICTS"
fi
echo ""

# Recommendation
if [ -z "$NEW_COMMITS" ]; then
    echo "🎯 RECOMMENDATION: Safe to commit and push directly"
    echo "   git add ."
    echo "   git commit -m 'your message'"
    echo "   git push origin $CURRENT_BRANCH"
else
    if [ -z "$CONFLICTS" ]; then
        echo "🎯 RECOMMENDATION: Safe to pull, no conflicts expected"
        echo "   git pull origin $CURRENT_BRANCH"
    else
        echo "🎯 RECOMMENDATION: Use safe pull strategy"
        echo "   git stash"
        echo "   git pull origin $CURRENT_BRANCH"
        echo "   git stash pop"
    fi
fi
