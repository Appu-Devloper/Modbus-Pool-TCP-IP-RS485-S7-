"""Launch a macOS bundle, check its real window/resources, then stop that test process."""
import json
from pathlib import Path
import plistlib
import subprocess
import sys
import time
import tempfile
from urllib.request import urlopen

bundle = Path(sys.argv[1]).resolve()
with (bundle / 'Contents/Info.plist').open('rb') as file:
    info = plistlib.load(file)
assert info['CFBundleShortVersionString'] == '1.1.0', info
assert (bundle / 'Contents/Resources' / info['CFBundleIconFile']).is_file()
log = tempfile.TemporaryFile()
process = subprocess.Popen([str(bundle / 'Contents/MacOS/ModbusUtility')], stdout=log, stderr=subprocess.STDOUT)
try:
    for _ in range(120):
        if process.poll() is not None:
            log.seek(0)
            raise AssertionError(log.read().decode(errors='replace')[-6000:])
        sockets = subprocess.run(['/usr/sbin/lsof', '-nP', '-a', '-p', str(process.pid), '-iTCP', '-sTCP:LISTEN', '-Fn'], capture_output=True, text=True).stdout
        found = False
        for line in sockets.splitlines():
            if not line.startswith('n127.0.0.1:'):
                continue
            origin = 'http://' + line[1:]
            try:
                with urlopen(origin, timeout=1) as response:
                    page = response.read().decode()
                if 'data-version="1.1.0"' not in page:
                    continue
                for resource in ('/static/app-icon.png', '/static/app.js', '/static/third-party.txt'):
                    with urlopen(origin + resource, timeout=1) as response:
                        assert response.status == 200 and response.read()
                found = True
                break
            except OSError:
                continue
        if found:
            import Quartz
            windows = Quartz.CGWindowListCopyWindowInfo(Quartz.kCGWindowListOptionOnScreenOnly, Quartz.kCGNullWindowID)
            owned = [w for w in windows if w.get('kCGWindowOwnerPID') == process.pid]
            if owned:
                print(json.dumps({'version': info['CFBundleShortVersionString'], 'icon': info['CFBundleIconFile'], 'native_window': True, 'resources': 'OK'}))
                break
        time.sleep(.25)
    else:
        raise AssertionError(f'Packaged app did not show a window and serve its workspace: sockets={sockets!r}, found={found}')
finally:
    process.terminate()
    try:
        process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait()
    log.seek(0)
    print(log.read().decode(errors="replace")[-6000:])
    log.close()
