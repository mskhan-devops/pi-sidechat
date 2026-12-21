#!/bin/bash

# PI-Desktop Side Chat Plugin Installer
# This script installs the plugin to the plugins directory and updates the registry

set -e

# Determine PI-Desktop directory
if [[ "$OSTYPE" == "darwin"* || "$OSTYPE" == "linux-gnu"* ]]; then
    PI_DIR="$HOME/.pi-desktop"
elif [[ "$OSTYPE" == "cygwin" || "$OSTYPE" == "msys" || "$OSTYPE" == "win32" ]]; then
    PI_DIR="$USERPROFILE/.pi-desktop"
    PI_DIR="${PI_DIR//\\//}"
fi

PLUGIN_DIR="$PI_DIR/plugins/installed/pi.sidechat"
REGISTRY_FILE="$PI_DIR/plugins/registry.json"

echo "Installing Side Chat plugin..."
echo "PI-Desktop directory: $PI_DIR"

# Create plugins directory if it doesn't exist
mkdir -p "$PI_DIR/plugins/installed"

# Copy plugin files
echo "Copying plugin files..."
mkdir -p "$PLUGIN_DIR"
cp -r manifest.json main.js renderer "$PLUGIN_DIR/"

# Update registry
echo "Updating plugin registry..."
if [ -f "$REGISTRY_FILE" ]; then
    # Backup registry
    cp "$REGISTRY_FILE" "$REGISTRY_FILE.backup"
    
    # Use Node.js to update the registry
    node -e "
const fs = require('fs');
const registryFile = '$REGISTRY_FILE';
const registry = JSON.parse(fs.readFileSync(registryFile, 'utf8'));

// Permissions are granted at install time from this registry entry, so they
// must always mirror manifest.json. A hardcoded list silently drops any
// permission added to the manifest later (e.g. clipboard.write), which makes
// the matching bridge calls fail with PERMISSION_DENIED at runtime.
const manifest = JSON.parse(fs.readFileSync('$PLUGIN_DIR/manifest.json', 'utf8'));

// Check if plugin already exists
const existingIndex = registry.findIndex(p => p.id === 'pi.sidechat');

const pluginEntry = {
  id: 'pi.sidechat',
  name: 'Side Chat',
  version: manifest.version || '1.0.0',
  enabled: true,
  scope: 'user',
  source: 'manual',
  bundled: false,
  status: 'active',
  permissions: manifest.permissions || [],
  path: 'installed/pi.sidechat',
  capabilities: ['view', 'commands'],
  description: 'A side chat panel to ask quick questions without interrupting your main conversation.',
  author: 'User'
};

if (existingIndex >= 0) {
  // Update existing entry
  registry[existingIndex] = pluginEntry;
  console.log('Updated existing plugin entry');
} else {
  // Add new entry
  registry.push(pluginEntry);
  console.log('Added new plugin entry');
}

fs.writeFileSync(registryFile, JSON.stringify(registry, null, 2));
console.log('Registry updated successfully');
"
else
    echo "Error: Registry file not found at $REGISTRY_FILE"
    echo "Please make sure PI-Desktop is installed and has been run at least once."
    exit 1
fi

echo ""
echo "✓ Plugin installed successfully!"
echo ""
echo "Please restart PI-Desktop to activate the plugin."
echo "After restart, press Mod+J and look for 'Side Chat' in the work panel."