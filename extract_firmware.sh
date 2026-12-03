#!/usr/bin/env bash
set -euo pipefail

# Directory of this script
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Paths
ZIP_FILE="${1:-"$SCRIPT_DIR/firmware.zip"}"
LEFT_DIR="$SCRIPT_DIR/Left"
RIGHT_DIR="$SCRIPT_DIR/Right"

if [[ ! -f "$ZIP_FILE" ]]; then
    echo "Error: Firmware archive '$ZIP_FILE' not found." >&2
    exit 1
fi

# Ensure destination directories exist
mkdir -p "$LEFT_DIR" "$RIGHT_DIR"

# Create a temporary directory for extraction and ensure cleanup on exit
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "Extracting $(basename "$ZIP_FILE")..."
unzip -q -o "$ZIP_FILE" -d "$TMP_DIR"

# Locate the UF2 firmware files
LEFT_SRC="$(find "$TMP_DIR" -name "sofle_left-nice_nano_v2-zmk.uf2" -type f | head -n 1)"
RIGHT_SRC="$(find "$TMP_DIR" -name "sofle_right-nice_nano_v2-zmk.uf2" -type f | head -n 1)"

if [[ -z "$LEFT_SRC" || ! -f "$LEFT_SRC" ]]; then
    echo "Error: 'sofle_left-nice_nano_v2-zmk.uf2' was not found in $ZIP_FILE." >&2
    exit 1
fi

if [[ -z "$RIGHT_SRC" || ! -f "$RIGHT_SRC" ]]; then
    echo "Error: 'sofle_right-nice_nano_v2-zmk.uf2' was not found in $ZIP_FILE." >&2
    exit 1
fi

# Move and rename to target locations
mv "$LEFT_SRC" "$LEFT_DIR/CURRENT.uf2"
mv "$RIGHT_SRC" "$RIGHT_DIR/CURRENT.uf2"

echo "Firmware successfully updated:"
echo "  ✓ Left  -> $LEFT_DIR/CURRENT.uf2"
echo "  ✓ Right -> $RIGHT_DIR/CURRENT.uf2"
