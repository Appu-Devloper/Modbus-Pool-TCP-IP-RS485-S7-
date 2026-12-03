import unittest
from app import app, parse_request


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_rejects_non_object_json(self):
        for endpoint in ('connect', 'read'):
            for data in ('[]', 'null', '42', '{'):
                response = self.client.post('/api/' + endpoint, data=data, content_type='application/json')
                self.assertEqual(response.status_code, 400)
                self.assertFalse(response.json['ok'])

    def test_rejects_form_and_oversized_body(self):
        self.assertEqual(self.client.post('/api/read', data={'ip':'localhost'}).status_code, 415)
        response = self.client.post('/api/read', data=' ' * 65537, content_type='application/json')
        self.assertEqual(response.status_code, 413)
        self.assertFalse(response.json['ok'])

    def test_modbus_range_boundary(self):
        with self.assertRaisesRegex(ValueError, 'extends beyond'):
            parse_request({'ip':'localhost', 'start_address':65535, 'length':2})
        self.assertEqual(parse_request({'ip':'localhost', 'start_address':65535, 'length':1}).length, 1)

    def test_security_headers_and_template(self):
        response = self.client.get('/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers['X-Frame-Options'], 'DENY')
        self.assertIn("default-src 'self'", response.headers['Content-Security-Policy'])
        self.assertIn(b'Export CSV', response.data)


if __name__ == '__main__':
    unittest.main()
