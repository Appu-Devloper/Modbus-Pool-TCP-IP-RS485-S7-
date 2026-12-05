from __future__ import annotations

import base64
import errno
import html
from pathlib import Path
import threading
import time

from app_metadata import APP_NAME, APP_VERSION, PUBLISHER

ROOT = Path(__file__).resolve().parent


def splash_html(error: str = "") -> str:
    logo = base64.b64encode((ROOT / 'static' / 'app-icon.png').read_bytes()).decode('ascii')
    status = html.escape(error) if error else 'Starting your communication workspace…'
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
    body{{margin:0;background:#142635;color:#fff;font:15px -apple-system,Segoe UI,sans-serif;
    display:grid;place-items:center;height:100vh}}main{{text-align:center;max-width:580px;padding:36px}}
    img{{width:124px;height:124px;border-radius:24px;box-shadow:0 14px 40px #0005}}
    h1{{font-size:36px;letter-spacing:-1px;margin:24px 0 10px}}p{{color:#bacbd8;line-height:1.7}}
    .brand{{color:#53cce6;font-size:12px;letter-spacing:3px;text-transform:uppercase}}
    .version{{font-size:12px;color:#8fa4b5;margin-top:36px}}
    .bar{{height:3px;background:#53cce6;width:72px;margin:28px auto;border-radius:2px}}
    </style></head><body><main><img src="data:image/png;base64,{logo}" alt="Herin Electronics">
    <h1>{APP_NAME}</h1><div class="brand">{PUBLISHER}</div>
    <p>Modbus TCP · RS485 · Siemens S7</p><div class="bar"></div>
    <p role="status">{status}</p><div class="version">Version {APP_VERSION}</div></main></body></html>'''


class DesktopAPI:
    """Only user-selected files can be saved through the desktop bridge."""
    def __init__(self):
        self._window = None

    def save_document(self, name, content):
        import webview
        if not isinstance(name, str) or not isinstance(content, str) or len(content) > 5_000_000:
            raise ValueError('Invalid document or document too large.')
        name = Path(name).name
        if Path(name).suffix.lower() not in ('.json', '.csv'):
            raise ValueError('Only JSON configurations and CSV readings can be saved.')
        result = self._window.create_file_dialog(webview.FileDialog.SAVE, save_filename=name)
        if not result:
            return None
        path = Path(result if isinstance(result, str) else result[0])
        path.write_text(content, encoding='utf-8')
        return path.name


def main(on_ready=None):
    import webview
    from webview.menu import Menu, MenuAction

    webview.settings['ALLOW_FILE_URLS'] = False
    webview.settings['ALLOW_DOWNLOADS'] = False
    api = DesktopAPI()
    window = webview.create_window(f'{APP_NAME} — {PUBLISHER}', html=splash_html(),
        js_api=api, width=1280, height=820, min_size=(900, 650),
        background_color='#142635', text_select=True, confirm_close=True)
    api._window = window
    state = {'server': None}
    closing = threading.Event()

    def closed():
        if closing.is_set():
            return
        closing.set()
        if state['server']:
            state['server'].close()
    window.events.closed += closed

    def dialog(name):
        window.run_js(f"if (typeof showDialog === 'function') showDialog('{name}')")

    menus = [Menu('Help', [MenuAction('User guide', lambda: dialog('help')),
        MenuAction('About Modbus Utility', lambda: dialog('about')),
        MenuAction('Release notes', lambda: dialog('info')),
        MenuAction('Privacy', lambda: dialog('privacy'))])]

    def start_workspace():
        started = time.monotonic()
        try:
            from waitress import create_server
            from app import app
            server = create_server(app, host='127.0.0.1', port=0)
            app.config["DESKTOP_ORIGIN"] = f"http://127.0.0.1:{server.effective_port}"
            state['server'] = server
            if closing.is_set():
                server.close()
                return
            def serve():
                try:
                    server.run()
                except OSError as exc:
                    if not (closing.is_set() and exc.errno == errno.EBADF):
                        raise
            threading.Thread(target=serve, daemon=True).start()
            # Allow the startup identity to be seen without delaying slow launches.
            if closing.wait(max(0, 1.2 - (time.monotonic() - started))):
                return
            window.load_url(f'http://127.0.0.1:{server.effective_port}')
            if on_ready:
                on_ready(window, server)
        except Exception as exc:
            if not closing.is_set():
                window.load_html(splash_html(f'Unable to start: {exc}. Close the app and try again.'))

    try:
        webview.start(start_workspace, menu=menus, debug=False,
            localization={'global.quitConfirmation': 'Quit Modbus Utility? Polling will stop. Save any configuration or readings you need before quitting.'})
    finally:
        closed()


if __name__ == '__main__':
    main()
