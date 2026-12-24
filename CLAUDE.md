# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

This is an Obsidian plugin that opens the current file in Grok Build and jumps to the cursor position. The plugin is written in TypeScript and uses the Obsidian API to integrate with the note-taking application.

## Architecture

- **Main Plugin Class**: `OpenInGrokBuildPlugin` extends Obsidian's `Plugin` class
- **Settings System**: Uses Obsidian's data storage with `OpenInGrokBuildSettings` interface
- **Cross-Platform Support**: Auto-detects platform-specific executable paths for Grok Build
- **Command Registration**: Registers the `Open in Grok Build` command (default hotkey `Mod+Shift+G`: `Command+Shift+G` on macOS, `Ctrl+Shift+G` on other platforms) and a configurable left-ribbon shortcut button
- **Settings UI**: Custom settings tab using Obsidian's `PluginSettingTab`

## Development Commands

```bash
# Development build with watch mode
npm run dev

# Production build with type checking
npm run build

# Package plugin into <plugin-id>-<version>.zip
npm run package

# Build and install plugin into an Obsidian vault (by vault name or vault path)
npm run install-plugin -- "MyVault"

# Version bump (updates manifest.json and versions.json)
npm run version

# Automated release (runs linting, formatting, version bump, commit, and push)
./release-patch.sh
```

## Project Structure

- `main.ts` - Main plugin implementation with all core functionality
- `manifest.json` - Plugin metadata for Obsidian
- `package.json` - Node.js dependencies and scripts
- `esbuild.config.mjs` - Build configuration for bundling
- `package.mjs` - Local packaging script (`<plugin-id>-<version>.zip`)
- `install.mjs` - Local install script targeting an Obsidian vault by name or path
- `version-bump.mjs` - Script to sync versions across files
- `release-patch.sh` - Automated release workflow script
- `tsconfig.json` - TypeScript compiler configuration

## Key Implementation Details

### File Path Resolution

The plugin uses `app.vault.adapter.getBasePath()` or `adapter.basePath` to resolve the full file path from Obsidian's vault-relative paths.

### Grok Build Integration

- Uses Node.js `execFile` to launch the configured Grok Build command with `--goto`
- Supports line and column positioning: `<grok-build-command> --goto file.md:line:column` (or `<grok-build-command> <vault-path> --goto file.md:line:column` when `openCurrentVault` is enabled)

### Settings Management

- Auto-detects the default Grok Build command on plugin load
- Persistent settings storage through Obsidian's data system
- Settings validation with Grok Build connection testing

## Build System

- **esbuild**: Fast TypeScript bundling with external Obsidian dependencies
- **Target**: ES2018 with CommonJS output
- **Development**: Inline sourcemaps and watch mode
- **Production**: Minified output without sourcemaps

## Release Process

The `release-patch.sh` script automates:

1. Git status verification
2. ESLint and TypeScript checks
3. Version bump (patch level)
4. Prettier formatting
5. Git commit and tagging
6. Remote repository push
