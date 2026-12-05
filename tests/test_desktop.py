import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock

from desktop_launcher import DesktopAPI, splash_html
from app_metadata import APP_VERSION
from app import app


class DesktopTests(unittest.TestCase):
    def test_save_only_to_user_selected_location(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / 'chosen.json'
            api = DesktopAPI()
            api._window = Mock()
            api._window.create_file_dialog.return_value = (str(target),)
            self.assertEqual(api.save_document('../requested.json', '{"port":502}'), 'chosen.json')
            self.assertEqual(target.read_text(), '{"port":502}')
            self.assertEqual(api._window.create_file_dialog.call_args.kwargs['save_filename'], 'requested.json')
            api._window.create_file_dialog.return_value = None
            self.assertIsNone(api.save_document('cancelled.csv', 'header'))
            self.assertFalse((Path(directory) / 'cancelled.csv').exists())

    def test_rejects_unexpected_save_types(self):
        api = DesktopAPI()
        api._window = Mock()
        for name, content in [('program.exe', 'data'), ('file.json', None), ('file.json', 'x' * 5_000_001)]:
            with self.assertRaises(ValueError):
                api.save_document(name, content)
        api._window.create_file_dialog.assert_not_called()

    def test_desktop_origin_restrictions(self):
        app.config['DESKTOP_ORIGIN'] = 'http://127.0.0.1:9999'
        try:
            with app.test_client() as client:
                self.assertEqual(client.get('/', base_url='http://evil.example').status_code, 403)
                self.assertEqual(client.get('/', base_url='http://127.0.0.1:9999', headers={'Origin':'https://evil.example'}).status_code, 403)
                response = client.get('/', base_url='http://127.0.0.1:9999')
                self.assertEqual(response.status_code, 200)
                self.assertIn("script-src 'self' 'unsafe-eval'", response.headers['Content-Security-Policy'])
        finally:
            app.config.pop('DESKTOP_ORIGIN', None)
        with app.test_client() as client:
            self.assertNotIn('unsafe-eval', client.get('/').headers['Content-Security-Policy'])

    def test_product_version_and_splash(self):
        self.assertIn(APP_VERSION, splash_html())
        self.assertIn('&lt;failure&gt;', splash_html('<failure>'))
        with app.test_client() as client:
            response = client.get('/')
            self.assertIn(f'data-version="{APP_VERSION}"'.encode(), response.data)
            for path in ('/static/app-icon.png', '/static/third-party.txt'):
                with client.get(path) as response:
                    self.assertEqual(response.status_code, 200)
