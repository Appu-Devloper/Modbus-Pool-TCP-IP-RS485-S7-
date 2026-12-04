"""Browser smoke checks and reproducible README screenshots using a local S7 simulator.
Run explicitly: .venv/bin/python tests/capture_ui.py (requires playwright and Chrome).
"""
import json
from pathlib import Path
import socket
import struct
import sys
import threading

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import app
from snap7.server import Server
from snap7.type import SrvArea
from waitress import create_server
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]

def free_port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]

web_port, plc_port = free_port(), free_port()
server = Server()
db = bytearray(64)
db[8:32] = struct.pack('>ffffff', 12.5, 24.75, 180.0, 48.125, 6.25, 92.5)
server.register_area(SrvArea.DB, 31, db)
server.start(tcp_port=plc_port)
web = create_server(app, host='127.0.0.1', port=web_port)
threading.Thread(target=web.run, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True)
        page = browser.new_page(viewport={'width':1440, 'height':900}, device_scale_factor=1)
        errors=[]
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'http://127.0.0.1:{web_port}')
        expect(page.locator('#connectBtn')).to_be_enabled()
        expect(page.locator('#singleBtn')).to_be_disabled()
        expect(page.locator('#serialFields')).to_be_hidden()
        page.screenshot(path=str(ROOT/'docs/images/communication-console.png'), full_page=True)
        page.locator('#connection_type').select_option('s7_tcp')
        expect(page.locator('#appDialog')).to_be_visible()
        expect(page.locator('#dialogTitle')).to_have_text('Siemens S7 — network setup')
        page.locator('#dialogOkBtn').click()
        expect(page.locator('#s7Fields')).to_be_visible()
        expect(page.locator('#readFields')).to_be_hidden()
        page.locator('#ip').fill('127.0.0.1')
        page.locator('#port').fill(str(plc_port))
        page.locator('#s7_count').fill('6')
        page.locator('#connectBtn').click()
        expect(page.locator('#singleBtn')).to_be_enabled()
        page.locator('#singleBtn').click()
        expect(page.locator('#validCount')).to_have_text('1')
        expect(page.locator('#dataBody tr')).to_have_count(6)
        expect(page.locator('#statusBadge')).to_have_text('Ready')
        assert page.locator('#monitor').bounding_box()['y'] < 170
        assert page.locator('#dataBody tr').last.bounding_box()['y'] < 900
        assert page.evaluate('document.documentElement.scrollHeight <= window.innerHeight'), 'Desktop page overflow'
        page.screenshot(path=str(ROOT/'docs/images/s7-data-monitor.png'),full_page=True)
        with page.expect_download() as download:
            page.locator('#exportBtn').click()
        content=Path(download.value.path()).read_text()
        assert 'DB31.DBD8' in content and '12.5' in content
        page.locator('#interval').fill('250')
        page.locator('#startBtn').click()
        expect(page.locator('#connection_type')).to_be_disabled()
        expect(page.locator('#validCount')).not_to_have_text('1')
        page.locator('#stopBtn').click()
        expect(page.locator('#connection_type')).to_be_enabled()
        expect(page.locator('#singleBtn')).to_be_enabled()
        # Saved configuration round trip.
        page.get_by_role('button', name='File', exact=True).click()
        page.once('dialog', lambda dialog: dialog.accept('s7-example.json'))
        with page.expect_download() as config_download:
            page.locator('#saveAsBtn').click()
        config=json.loads(Path(config_download.value.path()).read_text())
        assert config['config']['s7_count'] == '6'
        page.locator('#s7_offset').fill('16')
        page.locator('#s7_offset').blur()
        expect(page.locator('#singleBtn')).to_be_disabled()
        expect(page.locator('#exportBtn')).to_be_disabled()
        page.locator('#openFile').set_input_files({'name':'s7-example.json','mimeType':'application/json','buffer':json.dumps(config).encode()})
        expect(page.locator('#s7_offset')).to_have_value('8')
        # Failed read leaves an explicit error and usable retry controls.
        page.locator('#s7_db').fill('999')
        page.locator('#connectBtn').click()
        expect(page.locator('#singleBtn')).to_be_enabled()
        page.locator('#singleBtn').click()
        expect(page.locator('#appDialog')).to_be_visible()
        page.locator('#dialogOkBtn').click()
        expect(page.locator('#errorCount')).to_have_text('1')
        page.locator('#disconnectBtn').click()
        # Serial settings and responsive layouts.
        page.get_by_role('button', name='File', exact=True).click()
        page.locator('#newBtn').click()
        expect(page.locator('#pollCount')).to_have_text('0')
        page.locator('#connection_type').select_option('modbus_rtu_serial')
        expect(page.locator('#serialFields')).to_be_visible()
        expect(page.locator('#ip')).to_be_hidden()
        page.locator('#serial_port').fill('COM3')
        page.locator('#serial_port').blur()
        page.screenshot(path=str(ROOT/'docs/images/rs485-configuration.png'),full_page=True)
        for width in (390, 768):
            page.set_viewport_size({'width':width,'height':900})
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'Overflow at {width}'
            page.screenshot(path=str(ROOT / 'docs/images' / ('mobile-console.png' if width == 390 else 'tablet-console.png')), full_page=True)
        assert not errors, errors
        print('Browser checks passed: protocol modes, real S7 read, polling, export, config round trip, errors, mobile/tablet overflow.')
        browser.close()
finally:
    web.close()
    server.stop()
    server.destroy()
