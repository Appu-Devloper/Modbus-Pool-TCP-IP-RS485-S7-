# -*- mode: python ; coding: utf-8 -*-

from pathlib import Path
import sys
import os


ROOT = Path.cwd()
sys.path.insert(0, str(ROOT))
from app_metadata import APP_VERSION, APP_BUILD


a = Analysis(
    ["desktop_launcher.py"],
    pathex=[str(ROOT)],
    binaries=[],
    datas=[
        ("templates", "templates"),
        ("static", "static"),
        ("logo.png", "."),
    ],
    hiddenimports=[
        "serial.tools.list_ports",
        "serial.tools.list_ports_osx",
        "serial.tools.list_ports_linux",
        "serial.tools.list_ports_windows",
        "pymodbus.client",
    ],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="ModbusUtility",
    icon=str(ROOT / "assets" / ("app.ico" if sys.platform == "win32" else "app.icns")) if sys.platform in ("win32", "darwin") else None,
    version=str(ROOT / "assets/windows-version.txt") if sys.platform == "win32" else None,
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=os.environ.get("MACOS_SIGN_IDENTITY"),
    entitlements_file=None,
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=False,
    upx_exclude=[],
    name="ModbusUtility",
)

if sys.platform == "darwin":
    app = BUNDLE(
        coll,
        name="Modbus Utility.app",
        bundle_identifier="com.herinelectronics.modbusutility",
        version=APP_VERSION,
        icon=str(ROOT / "assets/app.icns"),
        info_plist={"CFBundleDisplayName": "Modbus Utility", "CFBundleShortVersionString": APP_VERSION, "CFBundleVersion": APP_BUILD, "NSHumanReadableCopyright": "Herin Electronics", "NSHighResolutionCapable": True},
    )
