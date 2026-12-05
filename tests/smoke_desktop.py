"""Exercise the real native renderer and assert its local server stops on quit."""
import json
import socket
import sys
import time
import tempfile
import threading
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from desktop_launcher import main, splash_html

results = {}

def snapshot(window, name):
    if sys.platform != 'darwin':
        return
    from webview.platforms.cocoa import BrowserView
    from PyObjCTools import AppHelper
    import AppKit
    done = threading.Event()
    output = Path(__file__).resolve().parents[1] / 'docs' / 'images' / name
    def capture():
        view = BrowserView.instances[window.uid].webview
        def received(image, error):
            if image:
                rep = AppKit.NSBitmapImageRep.imageRepWithData_(image.TIFFRepresentation())
                rep.representationUsingType_properties_(AppKit.NSBitmapImageFileTypePNG, {}).writeToFile_atomically_(str(output), True)
            done.set()
        view.takeSnapshotWithConfiguration_completionHandler_(None, received)
    AppHelper.callAfter(capture)
    assert done.wait(10), 'Screenshot timed out'
    assert output.exists()


def check(window, server):
    try:
        for _ in range(100):
            if window.evaluate_js('document.body.dataset.version || null') == '1.1.0':
                break
            time.sleep(.1)
        else:
            raise AssertionError('Workspace did not load')
        assert window.evaluate_js("typeof window.pywebview.api.save_document") == 'function'
        for button, title in [('versionBtn', 'About Modbus Utility'), ('sidebarHelpBtn', 'Help & support'), ('infoBtn', 'Release notes'), ('licensesBtn', 'Open-source licenses')]:
            window.evaluate_js(f"document.getElementById('{button}').click()")
            assert window.evaluate_js("document.getElementById('dialogTitle').textContent") == title
            assert window.evaluate_js("document.getElementById('appDialog').open")
            if button in ('versionBtn', 'sidebarHelpBtn'):
                time.sleep(.2)
                snapshot(window, 'desktop-about.png' if button == 'versionBtn' else 'desktop-help.png')
            window.evaluate_js("document.getElementById('appDialog').close()")
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / 'native-save.json'
            original_dialog = window.create_file_dialog
            window.create_file_dialog = lambda *args, **kwargs: (str(target),)
            window.evaluate_js("window.saveResult = null; window.pywebview.api.save_document('native-save.json', '{\"port\":502}').then(value => window.saveResult = value)")
            for _ in range(100):
                if target.exists(): break
                time.sleep(.1)
            assert json.loads(target.read_text()) == {'port': 502}
            window.create_file_dialog = original_dialog
        window.load_html(splash_html())
        time.sleep(.5)
        snapshot(window, 'desktop-startup.png')
        results['port'] = int(server.effective_port)
        results['passed'] = True
    except Exception as exc:
        results['error'] = repr(exc)
    finally:
        window.confirm_close = False
        window.destroy()

main(check)
assert results.get('passed'), results
with socket.socket() as sock:
    sock.settimeout(1)
    assert sock.connect_ex(('127.0.0.1', results['port'])) != 0, 'Server still listening after quit'
print(json.dumps(results))
