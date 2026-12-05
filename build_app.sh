#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [[ "${SIGNED_RELEASE:-0}" == "1" ]]; then
    [[ "$(uname -s)" == "Darwin" ]] || { echo "Signed release requires macOS." >&2; exit 1; }
    : "${MACOS_SIGN_IDENTITY:?Set a Developer ID Application signing identity}"
    : "${MACOS_NOTARY_PROFILE:?Set a notarytool keychain profile}"
    export MACOS_SIGN_IDENTITY
fi

python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt pyinstaller waitress pillow
python prepare_assets.py
app_version=$(python -c 'from app_metadata import APP_VERSION; print(APP_VERSION)')
pyinstaller --clean --noconfirm ModbusUtility.spec

mkdir -p release
archive="$PWD/release/ModbusUtility-$(uname -s)-$(uname -m).zip"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp README_USER_MAC_LINUX.txt "$stage/README.txt"
if [[ "$(uname -s)" == "Darwin" ]]; then
    ditto "dist/Modbus Utility.app" "$stage/Modbus Utility.app"
    ln -s /Applications "$stage/Applications"
    suffix="-UNSIGNED"
    if [[ "${SIGNED_RELEASE:-0}" == "1" ]]; then
        suffix=""
        codesign --verify --deep --strict --verbose=2 "$stage/Modbus Utility.app"
        ditto -c -k --keepParent "$stage/Modbus Utility.app" "$stage/notarize.zip"
        xcrun notarytool submit "$stage/notarize.zip" --keychain-profile "$MACOS_NOTARY_PROFILE" --wait
        xcrun stapler staple "$stage/Modbus Utility.app"
        xcrun stapler validate "$stage/Modbus Utility.app"
        spctl --assess --type execute --verbose=2 "$stage/Modbus Utility.app"
        rm "$stage/notarize.zip"
    fi
    dmg="$stage/ModbusUtility.dmg"
    payload="$stage/payload"
    mkdir "$payload"
    mv "$stage/Modbus Utility.app" "$stage/Applications" "$stage/README.txt" "$payload/"
    hdiutil create -volname "Modbus Utility" -srcfolder "$payload" -ov -format UDZO "$dmg"
    if [[ "${SIGNED_RELEASE:-0}" == "1" ]]; then
        codesign --force --timestamp --sign "$MACOS_SIGN_IDENTITY" "$dmg"
        xcrun notarytool submit "$dmg" --keychain-profile "$MACOS_NOTARY_PROFILE" --wait
        xcrun stapler staple "$dmg"
        xcrun stapler validate "$dmg"
    fi
    archive="$PWD/release/ModbusUtility-$app_version-macOS-$(uname -m)$suffix.dmg"
    cp "$dmg" "$archive"
    (cd release && shasum -a 256 "$(basename "$archive")") > "$archive.sha256"
else
    cp -R dist/ModbusUtility "$stage/ModbusUtility"
    rm -f "$archive"
    (cd "$stage" && zip -qr "$archive" ModbusUtility README.txt)
fi
echo "User download created: $archive"
