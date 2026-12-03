import socket
import struct
import unittest
from unittest.mock import patch

from app import app
from s7_reader import parse_s7, execute_s7
from snap7.server import Server
from snap7.type import SrvArea


class S7Tests(unittest.TestCase):
    def test_validation(self):
        for change in ({'s7_slot': 32}, {'s7_rack': -1}, {'s7_count': 0},
                       {'s7_offset': 65535}, {'s7_type': 'STRING'},
                       {'timeout': 'nan'}, {'s7_count': 1.5}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                parse_s7({'ip': '127.0.0.1', **change})

    def test_decoding_and_cleanup(self):
        for kind, raw, expected in [('REAL', struct.pack('>f', 12.5), 12.5),
                                     ('INT', b'\xff\xfe', -2),
                                     ('DINT', struct.pack('>i', -123456), -123456),
                                     ('BYTE', b'\xff', 255)]:
            with patch('s7_reader.snap7.Client') as factory:
                factory.return_value.read_area.return_value = raw
                result = execute_s7(parse_s7({'ip': 'localhost', 's7_type': kind}), True)
                self.assertEqual(result['data'][0]['value'], expected)
                factory.return_value.disconnect.assert_called_once()
        with patch('s7_reader.snap7.Client') as factory:
            factory.return_value.connect.side_effect = RuntimeError('timeout')
            with self.assertRaisesRegex(ConnectionError, 'negotiation failed'):
                execute_s7(parse_s7({'ip': 'localhost'}))
            factory.return_value.disconnect.assert_called_once()

    def test_api_validation(self):
        client = app.test_client()
        for endpoint in ('connect', 'read'):
            response = client.post('/api/' + endpoint, json={'connection_type': 's7_tcp', 'ip': 'localhost', 's7_slot': 32})
            self.assertEqual(response.status_code, 400)

    def test_real_protocol_simulator(self):
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0))
            port = sock.getsockname()[1]
        server = Server()
        db = bytearray(32)
        db[8:16] = struct.pack('>ff', 12.5, -2.25)
        server.register_area(SrvArea.DB, 31, db)
        server.start(tcp_port=port)
        try:
            client = app.test_client()
            payload = {'connection_type': 's7_tcp', 'ip': '127.0.0.1', 'port': port, 's7_count': 2}
            response = client.post('/api/connect', json=payload)
            self.assertEqual(response.status_code, 200, response.json)
            response = client.post('/api/read', json=payload)
            self.assertEqual(response.status_code, 200, response.json)
            self.assertEqual([r['value'] for r in response.json['data']], [12.5, -2.25])
            self.assertEqual(response.json['data'][1]['address'], 'DB31.DBD12')
            payload['s7_db'] = 999
            self.assertEqual(client.post('/api/read', json=payload).status_code, 502)
        finally:
            server.stop()
            server.destroy()


if __name__ == '__main__':
    unittest.main()
