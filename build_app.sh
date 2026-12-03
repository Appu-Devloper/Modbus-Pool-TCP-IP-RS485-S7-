#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt pyinstaller waitress
pyinstaller --clean --noconfirm ModbusUtility.spec

mkdir -p release
archive="$PWD/release/ModbusUtility-$(uname -s)-$(uname -m).zip"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp README_USER_MAC_LINUX.txt "$stage/README.txt"
if [[ "$(uname -s)" == "Darwin" ]]; then
    ditto "dist/Modbus Utility.app" "$stage/Modbus Utility.app"
    ln -s /Applications "$stage/Applications"
    ditto -c -k --sequesterRsrc "$stage" "$archive"
else
    cp -R dist/ModbusUtility "$stage/ModbusUtility"
    rm -f "$archive"
    (cd "$stage" && zip -qr "$archive" ModbusUtility README.txt)
fi
echo "User download ZIP created: $archive"
