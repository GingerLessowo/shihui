import importlib.util
import io
import json
from pathlib import Path
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('local_app', ROOT / 'local_app.py')
app = importlib.util.module_from_spec(spec)
spec.loader.exec_module(app)


class LocalAppTests(unittest.TestCase):
    def test_all_required_assets_are_available(self):
        for route in app.ASSETS:
            status, content_type, body = app.response_for_path(route)
            self.assertEqual(status, 200, route)
            self.assertTrue(body)
            self.assertIn('charset=utf-8', content_type)

    def test_project_and_system_files_are_not_served(self):
        for path in ['/README.md', '/local_app.py', '/.git/config', '/../README.md', '/%2e%2e/README.md', '/dist/', '/etc/passwd']:
            self.assertEqual(app.response_for_path(path)[0], 404, path)

    def test_health_identifies_this_app(self):
        status, content_type, body = app.response_for_path('/__shihui__/health')
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)['app'], app.APP_ID)

    def test_query_string_does_not_change_the_asset(self):
        self.assertEqual(app.response_for_path('/app.js?v=2'), app.response_for_path('/app.js'))

    def test_get_response_contains_the_page_and_utf8_headers(self):
        handler = object.__new__(app.Handler)
        handler.path = '/'
        handler.request_version = 'HTTP/1.1'
        handler.command = 'GET'
        handler.requestline = 'GET / HTTP/1.1'
        handler.wfile = io.BytesIO()
        handler.do_GET()
        headers, body = handler.wfile.getvalue().split(b'\r\n\r\n', 1)
        self.assertIn(b'200 OK', headers)
        self.assertIn(b'text/html; charset=utf-8', headers)
        self.assertIn(b'Cache-Control: no-store', headers)
        self.assertEqual(body, (ROOT / 'dist/index.html').read_bytes())

    def test_head_response_sends_headers_without_page_body(self):
        handler = object.__new__(app.Handler)
        handler.path = '/app.js'
        handler.request_version = 'HTTP/1.1'
        handler.command = 'HEAD'
        handler.requestline = 'HEAD /app.js HTTP/1.1'
        handler.wfile = io.BytesIO()
        handler.do_HEAD()
        headers, body = handler.wfile.getvalue().split(b'\r\n\r\n', 1)
        self.assertIn(b'200 OK', headers)
        self.assertEqual(body, b'')

    def test_server_binds_to_loopback_and_can_stop_cleanly(self):
        with patch.object(app, 'already_running', return_value=False), patch.object(app, 'ThreadingHTTPServer') as factory:
            server = factory.return_value
            server.serve_forever.side_effect = KeyboardInterrupt
            self.assertEqual(app.main(['--no-browser']), 0)
            factory.assert_called_once_with(('127.0.0.1', 8765), app.Handler)
            server.server_close.assert_called_once()

    def test_file_check_does_not_open_a_socket_or_browser(self):
        with patch.object(app, 'ThreadingHTTPServer', side_effect=AssertionError('unexpected socket')), patch.object(app, 'open_browser', side_effect=AssertionError('unexpected browser')):
            self.assertEqual(app.main(['--check']), 0)

    def test_unavailable_server_gives_a_file_fallback(self):
        with patch.object(app, 'already_running', return_value=False), patch.object(app, 'ThreadingHTTPServer', side_effect=PermissionError('socket unavailable')), patch.object(app, 'open_browser') as browser:
            self.assertEqual(app.main(['--no-browser']), 1)
            browser.assert_not_called()

    def test_existing_local_app_is_reused(self):
        with patch.object(app, 'already_running', return_value=True), patch.object(app, 'ThreadingHTTPServer') as server, patch.object(app, 'open_browser') as browser:
            self.assertEqual(app.main([]), 0)
            server.assert_not_called()
            browser.assert_called_once_with('http://127.0.0.1:8765/')


if __name__ == '__main__':
    unittest.main()
