# -*- mode: python ; coding: utf-8 -*-

from pathlib import Path
import sys


ROOT = Path.cwd()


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
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name="ModbusUtility",
)

if sys.platform == "darwin":
    app = BUNDLE(
        coll,
        name="Modbus Utility.app",
        bundle_identifier="com.herinelectronics.modbusutility",
        version="1.0.0",
        info_plist={"CFBundleDisplayName": "Modbus Utility"},
    )
