"""Run the local-only Shihui app with Python's standard library."""
from __future__ import annotations

import argparse
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import shutil
import subprocess
import sys
from urllib.parse import urlsplit
import webbrowser

ROOT = Path(__file__).resolve().parent
APP_ID = 'shihui-local-v1'
HOST = '127.0.0.1'
PORT = 8765
ASSETS = {
    '/': ('index.html', 'text/html; charset=utf-8'),
    '/index.html': ('index.html', 'text/html; charset=utf-8'),
    '/style.css': ('style.css', 'text/css; charset=utf-8'),
    '/search.js': ('search.js', 'text/javascript; charset=utf-8'),
    '/library.js': ('library.js', 'text/javascript; charset=utf-8'),
    '/app.js': ('app.js', 'text/javascript; charset=utf-8'),
}


def response_for_path(path: str) -> tuple[int, str, bytes]:
    """Only expose the app assets; never serve the project or user files."""
    route = urlsplit(path).path
    if route == '/__shihui__/health':
        return 200, 'application/json; charset=utf-8', json.dumps({'app': APP_ID}).encode()
    asset = ASSETS.get(route)
    if asset is None:
        return 404, 'text/plain; charset=utf-8', '页面不存在。'.encode('utf-8')
    filename, content_type = asset
    try:
        return 200, content_type, (ROOT / 'dist' / filename).read_bytes()
    except OSError:
        return 503, 'text/plain; charset=utf-8', '应用文件不完整，请保留整个项目文件夹。'.encode('utf-8')


class Handler(BaseHTTPRequestHandler):
    def respond(self, head_only=False):
        status, content_type, body = response_for_path(self.path)
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
        self.end_headers()
        if not head_only:
            self.wfile.write(body)

    def do_GET(self):
        self.respond()

    def do_HEAD(self):
        self.respond(head_only=True)

    def log_message(self, format, *args):
        # Avoid printing imported data or search queries to the launcher console.
        pass


def already_running(port: int) -> bool:
    connection = http.client.HTTPConnection(HOST, port, timeout=1)
    try:
        connection.request('GET', '/__shihui__/health')
        response = connection.getresponse()
        return response.status == 200 and json.loads(response.read(4096)).get('app') == APP_ID
    except (OSError, ValueError, AttributeError, http.client.HTTPException):
        return False
    finally:
        connection.close()


def open_browser(url: str) -> bool:
    try:
        windows_cmd = shutil.which('cmd.exe') if sys.platform != 'win32' else None
        if windows_cmd:
            subprocess.Popen([windows_cmd, '/c', 'start', '', url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            return True
        return webbrowser.open(url)
    except (OSError, webbrowser.Error):
        return False


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description='拾回本地版：启动后自动打开浏览器。')
    parser.add_argument('--no-browser', action='store_true', help='不自动打开浏览器')
    parser.add_argument('--check', action='store_true', help='检查应用文件，不启动服务')
    args = parser.parse_args(argv)
    for route in ASSETS:
        if response_for_path(route)[0] != 200:
            print('应用文件不完整。请保留 dist 文件夹和启动程序。', file=sys.stderr)
            return 1
    if args.check:
        print('本地版文件完整。默认地址：http://127.0.0.1:8765/')
        return 0
    url = f'http://{HOST}:{PORT}/'
    if already_running(PORT):
        print(f'拾回已经启动：{url}', flush=True)
        if not args.no_browser:
            open_browser(url)
        return 0
    try:
        server = ThreadingHTTPServer((HOST, PORT), Handler)
    except OSError as error:
        print(f'本地服务未能启动：{error}', file=sys.stderr)
        print('请检查 8765 端口是否被占用，或直接双击“拾回.html”使用离线文件版。', file=sys.stderr)
        return 1
    print(f'拾回本地版已启动：{url}', flush=True)
    print('请保留这个窗口。关闭窗口或按 Ctrl+C 可停止服务。', flush=True)
    print('资料只保存在当前浏览器，换设备或清理浏览器前请下载备份。', flush=True)
    if not args.no_browser and not open_browser(url):
        print('浏览器未能自动打开，请手动打开上面的地址。', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n拾回已停止。')
    finally:
        server.server_close()
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
