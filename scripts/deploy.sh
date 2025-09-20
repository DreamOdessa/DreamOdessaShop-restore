#!/bin/bash

echo "🚀 Starting deployment preparation..."

# Step 1: Clean potential conflicts
echo "🧹 Cleaning deployment conflicts..."

# Run force push to sync database schema
echo "📊 Syncing database schema..."
npm run db:push --force

if [ $? -eq 0 ]; then
    echo "✅ Database schema synced successfully"
else
    echo "❌ Database sync failed"
    exit 1
fi

echo "🎯 Deployment preparation completed!"
echo ""
echo "Next steps:"
echo "1. Click Deploy button in Replit"
echo "2. If prompted about conflicts, choose 'Yes' to resolve them"
echo "3. Your app will be deployed with clean database schema"